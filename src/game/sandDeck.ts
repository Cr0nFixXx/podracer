// ===== Dynamic sand, the part that draws (2026-12-05) – the data and the rules are in sandField.ts =====
// The field's bytes are one texture (R8, n × n, wrap = repeat). A loose-ground material reads it at `world xz / window size`: the
// toroidal addressing of the field and the repeat of the texture are the same thing, so the lookup needs no origin. From three reads
// it takes the slope of the relief (the furrows are lit and shaded by the sun like the ground itself) and its height (a trough is a
// little darker, a rim a little lighter). The relief fades out towards the edge of the window and with distance – beyond it the flat
// stripes of groundTracks.ts stand in for it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { SandField, SAND_DEPTH, SAND_RANGE, SAND_RIM, SAND_SNAP, sandFromTracks, sandGrid } from './sandField';
import { TO_SUN } from './render/surface';
import type { TrackLayer } from './groundTracks';
import { uniform } from './render/shared';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Break, Fn, If, Loop, abs, cameraPosition, clamp, float, max, min, mix, normalize, oneMinus, positionWorld, select, smoothstep, texture, vec2 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** the middle of the window lies this far ahead of the camera, metres (along its view, on the ground) */
export const SAND_AHEAD = 34;
/** the relief fades out between these distances from the camera, metres */
export const SAND_FADE: [number, number] = [55, 95];
/** the shadow inside a furrow is worked out up to this distance, metres */
export const SHADE_REACH: [number, number] = [30, 46];
/** the look into a furrow: reach in metres (from … to), steps */
export const LOOK_REACH: [number, number] = [20, 32];
const LOOK_STEPS = 9;

/** How a ground gives way: `deep` = how much deeper than the field says, `edge` = 0 a soft bowl (dry sand slides back) … 1 walls as if cut (snow). */
export interface Cut { deep: number; edge: number; /** height of the rims against the same measure: snow is pressed, not thrown out */ rim?: number }
const SOFT: Cut = { deep: 1, edge: 0 };
/** the depth of a trough reshaped: d 0 … 1 in, the same ends out, the way between them steeper by up to 2.6 */
const EDGE_LO = 0.16, EDGE_HI = 0.74;

/** What a loose-ground material reads (materials.ts → `surfaceMaterial`, option `sand`). */
export interface SandLook {
  /** Relief at a point of the ground (`wxz` = world x, z; `dist` = distance from the camera): `grad` = its slope (∂h/∂x, ∂h/∂z),
   *  `h` = its height in troughs (−1 = a fresh trough … 0 = level … about +0.4 = a fresh rim). Both are faded already. */
  relief: (wxz: N, dist: N, cut?: Cut) => { grad: N; h: N; crest: N };
  /** How much sun reaches a point of the ground (1 = all of it): a trough lies in the shadow of its own rim. */
  shade?: (wxz: N, dist: N, cut: Cut) => N;
  /** Where the eye really meets a furrow: metres (x, z) from the point of the level ground to the wall or floor behind it. Without it a trough
   *  is a picture on a flat road; with it the near rim hides the floor and the floor moves against the ground beside it. */
  look?: (wxz: N, dist: N, cut: Cut) => N;
  lift?: (wxz: N, cut?: Cut) => N;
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
  const carve = (h: N, c: Cut): N => { if (!c.edge && !c.rim) return h.mul(c.deep); const d = h.negate().div(SAND_DEPTH); return select(d.greaterThan(0), (c.edge ? mix(d, smoothstep(EDGE_LO, EDGE_HI, d), c.edge) : d).mul(-SAND_DEPTH), h.mul(c.rim ?? 1)).mul(c.deep); };
  const lift = (p: N, c: Cut = SOFT) => carve(texture(tex, p.div(size)).level(0).r.sub(128 / 255).mul(toM), c).mul(edge(p));
  // A walk of five steps towards the sun over the same height field. A step goes up by a fifth of what a rim can stand above a trough, so the way is
  // long when the sun is low; what is higher than the ray on its way there takes the light.
  const shade = (wxz: N, dist: N, cut: Cut): N => Fn(() => {
    const { deep } = cut;
    const lit = float(1).toVar(), near = oneMinus(smoothstep(SHADE_REACH[0], SHADE_REACH[1], dist)).toVar();
    If(near.greaterThan(0.01), () => {
      const way = TO_SUN.xz.div(max(TO_SUN.y, 0.09)).toVar(), h0 = lift(wxz, cut).toVar(), block = float(0).toVar(), most = (SAND_DEPTH + SAND_RIM) * deep;
      for (let k = 1; k <= 5; k++) { const up = most * (k / 5) ** 1.25, go = way.mul(up), far = max(abs(go.x), abs(go.y)), f = min(float(2.4).div(max(far, 1e-3)), 1); block.assign(max(block, lift(wxz.add(go.mul(f)), cut).sub(h0).sub(f.mul(up)))); }
      lit.assign(oneMinus(smoothstep(0.004, 0.045 * deep, block).mul(0.86).mul(near)));
    });
    return lit;
  })();
  // The way of the eye down into the ground: from the top of a rim to the floor of a trough in LOOK_STEPS steps, then the crossing between the
  // last two. Level ground stops the walk after the first third. Flat looks are held back, they would slide over several metres.
  const look = (wxz: N, dist: N, cut: Cut): N => Fn(() => {
    const { deep } = cut;
    const out = vec2(0, 0).toVar(), near = oneMinus(smoothstep(LOOK_REACH[0], LOOK_REACH[1], dist)).toVar();
    If(near.greaterThan(0.01), () => {
      const v = normalize(cameraPosition.sub(positionWorld)).toVar(), way = v.xz.div(max(v.y, 0.16)).mul(near).toVar(), top = SAND_RIM * deep * (cut.rim ?? 1), step = (SAND_DEPTH * deep + top) / LOOK_STEPS;
      const at = float(top).toVar(), was = float(top).toVar(), h = lift(wxz.add(way.mul(top)), cut).toVar(), before = float(h).toVar();
      Loop(LOOK_STEPS, () => { If(at.lessThanEqual(h), () => { Break(); }); was.assign(at); before.assign(h); at.subAssign(step); h.assign(lift(wxz.add(way.mul(at)), cut)); });
      const over = was.sub(before), under = h.sub(at), t = clamp(over.div(max(over.add(under), 1e-4)), 0, 1);
      out.assign(way.mul(mix(was, at, t)));
    });
    return out;
  })();
  const relief = (wxz: N, dist: N, cut: Cut = SOFT) => {
    const uvF: N = wxz.div(size), e = 1 / n;
    const h0: N = texture(tex, uvF).r, hx: N = texture(tex, uvF.add(vec2(e, 0))).r, hz: N = texture(tex, uvF.add(vec2(0, e))).r;
    const k = edge(wxz).mul(oneMinus(smoothstep(SAND_FADE[0], SAND_FADE[1], dist)));
    const flat = h0.sub(128 / 255).mul(toM / SAND_DEPTH), d = flat.negate(), t = clamp(d.sub(EDGE_LO).div(EDGE_HI - EDGE_LO), 0, 1);
    const h = (cut.edge ? select(d.greaterThan(0), mix(d, t.mul(t).mul(float(3).sub(t.mul(2))), cut.edge).negate(), flat) : flat).mul(k);
    const steeper: N = cut.edge ? select(d.greaterThan(0), mix(float(1), t.mul(oneMinus(t)).mul(6 / (EDGE_HI - EDGE_LO)), cut.edge), float(cut.rim ?? 1)) : select(d.greaterThan(0), float(1), float(cut.rim ?? 1));
    const x0 = level >= 2 ? texture(tex, uvF.sub(vec2(e, 0))).r : h0;
    const z0 = level >= 2 ? texture(tex, uvF.sub(vec2(0, e))).r : h0;
    const grad = vec2(hx.sub(x0), hz.sub(z0)).mul(cut.deep * toM / (level >= 2 ? 2 * cell : cell)).mul(k).mul(steeper);
    return { grad, h, crest: smoothstep(0.015, 0.37, h) };
  };
  const dir = new THREE.Vector3();
  return {
    field, look: { relief, shade, look: level >= 2 ? look : undefined, lift: level >= 2 ? lift : undefined },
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
