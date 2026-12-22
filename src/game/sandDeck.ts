// ===== Dynamic sand, the part that draws (2026-12-05) – the data and the rules are in sandField.ts =====
// The field's bytes are one texture (R8, n × n, wrap = repeat). A loose-ground material reads it at `world xz / window size`: the
// toroidal addressing of the field and the repeat of the texture are the same thing, so the lookup needs no origin. From three reads
// it takes the slope of the relief (the furrows are lit and shaded by the sun like the ground itself) and its height (a trough is a
// little darker, a rim a little lighter). The relief fades out towards the edge of the window and with distance – beyond it the flat
// stripes of groundTracks.ts stand in for it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { SandField, SAND_DEPTH, SAND_RANGE, SAND_SNAP, sandFromTracks, sandGrid } from './sandField';
import type { TrackLayer } from './groundTracks';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, max, oneMinus, smoothstep, texture, uniform, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** the middle of the window lies this far ahead of the camera, metres (along its view, on the ground) */
export const SAND_AHEAD = 34;
/** the relief fades out between these distances from the camera, metres */
export const SAND_FADE: [number, number] = [55, 95];

/** What a loose-ground material reads (materials.ts → `surfaceMaterial`, option `sand`). */
export interface SandLook {
  /** Relief at a point of the ground (`wxz` = world x, z; `dist` = distance from the camera): `grad` = its slope (∂h/∂x, ∂h/∂z),
   *  `h` = its height in troughs (−1 = a fresh trough … 0 = level … about +0.4 = a fresh rim). Both are faded already. */
  relief: (wxz: N, dist: N) => { grad: N; h: N; crest: N };
  lift?: (wxz: N) => N;
}
export interface SandDeck {
  field: SandField; look: SandLook;
  /** Per frame, before the tracks layer steps: the window follows the camera; ground that entered gets back the tracks the layer holds. */
  follow: (cam: THREE.Camera, layer: TrackLayer | null, time: number) => void;
  /** what `TrackLayer.step` is given: a stretch an engine bank has flown over loose ground */
  sink: (x0: number, z0: number, x1: number, z1: number, hw: number, pressure: number) => void;
  /** Per frame, after it: the wind (`life` = seconds a track lives on this ground, Infinity = moon dust), then the upload. */
  settle: (dt: number, life: number) => void;
}

/** `level` = the graphics setting „Dynamischer Boden" (1 | 2). */
export function buildSandDeck(level: number, disp: { dispose: () => void }[]): SandDeck | null {
  const grid = sandGrid(level); if (!grid) return null;
  const field = new SandField(grid.n, grid.cell), { n, cell, size } = field, half = size / 2;
  const tex = new THREE.DataTexture(field.bytes, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true; field.dirty = false;
  disp.push(tex);
  const centre: N = uniform(new THREE.Vector2(0, 0));
  // (the window moves in steps of SAND_SNAP: around the point the camera asked for it reaches at least half − SAND_SNAP / 2)
  const edge0 = half - SAND_SNAP / 2 - 14, edge1 = half - SAND_SNAP / 2 - 2, toM = (255 / 127) * SAND_RANGE;
  const edge = (p: N) => { const d = abs(p.sub(centre)); return oneMinus(smoothstep(edge0, edge1, max(d.x, d.y))); };
  const lift = (p: N) => texture(tex, p.div(size)).level(0).r.sub(128 / 255).mul(toM).mul(edge(p));
  const relief = (wxz: N, dist: N) => {
    // Lossless early-out: `tex` has no mipmaps (`.level(0)` is identical); skip 3–5 reads outside the 95 m window.
    const res = Fn(() => {
      const k = edge(wxz).mul(oneMinus(smoothstep(SAND_FADE[0], SAND_FADE[1], dist)));
      const out = vec3(0.0).toVar();
      If(k.greaterThan(0.001), () => {
        const uvF: N = wxz.div(size), e = 1 / n;
        const h0: N = texture(tex, uvF).level(0).r;
        const hx: N = texture(tex, uvF.add(vec2(e, 0))).level(0).r;
        const hz: N = texture(tex, uvF.add(vec2(0, e))).level(0).r;
        const h = h0.sub(128 / 255).mul(toM / SAND_DEPTH).mul(k);
        const x0 = level >= 2 ? texture(tex, uvF.sub(vec2(e, 0))).level(0).r : h0;
        const z0 = level >= 2 ? texture(tex, uvF.sub(vec2(0, e))).level(0).r : h0;
        const grad = vec2(hx.sub(x0), hz.sub(z0)).mul(toM / (level >= 2 ? 2 * cell : cell)).mul(k);
        out.assign(vec3(grad, h));
      });
      return out;
    })();
    return { grad: res.xy, h: res.z, crest: smoothstep(0.015, 0.37, res.z) };
  };
  const dir = new THREE.Vector3();
  return {
    field, look: { relief, lift: level >= 2 ? lift : undefined },
    follow: (cam, layer, time) => {
      cam.getWorldDirection(dir); // (not normalised on the ground: a camera that looks down has its ground close by)
      const x = cam.position.x + dir.x * SAND_AHEAD, z = cam.position.z + dir.z * SAND_AHEAD;
      centre.value.set(x, z);
      const rects = field.moveTo(x, z);
      if (rects.length && layer) sandFromTracks(field, layer, rects, time);
    },
    sink: (x0, z0, x1, z1, hw, pressure) => { field.stamp(x0, z0, x1, z1, hw, pressure); },
    settle: (dt, life) => { field.relax(dt, life); if (field.dirty) { tex.needsUpdate = true; field.dirty = false; } },
  };
}
