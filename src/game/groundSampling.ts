import type { Texture } from 'three';
import * as TSLmod from 'three/tsl';
import type { TexSet, DetailKind } from './textures';

// Match the node types of materials.ts (TSL swizzles are resolved by the backend).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { abs, clamp, dFdx, dFdy, dot, float, floor, fract, mix, normalize, oneMinus, smoothstep, step, texture, vec2, vec3, vec4 } = TSLmod as N;

/** Move material into the lower layer's hollows only within the transition.
 * Bounded contrast keeps coverage monotone and the 0/1 endpoints exact. */
export function settleEdge(coverage: N, contrast: N, detail: N) {
  const t = clamp(coverage, 0, 1);
  const offset = clamp(contrast, -0.87, 0.87).mul(detail);
  return smoothstep(0, 1, t.add(t.mul(oneMinus(t)).mul(offset)));
}

/** A triangle's three corners reference three patches of one scan. Neighbours
 * share the transforms on their common edge; the third weight goes to zero.
 * Gradients belong to the continuous surface, not to the jumps in the hash. */
export function patches(q: N, rotation: number) {
  const grid = vec2(q.x.sub(q.y.mul(0.577350269)), q.y.mul(1.154700538)).mul(1.48);
  const base = floor(grid), f = fract(grid), sum = f.x.add(f.y), upper = step(1, sum);
  const bary = vec3(abs(oneMinus(sum)), mix(f, oneMinus(f.yx), upper));
  const w = bary.mul(bary).mul(bary);
  const weights = w.div(dot(w, vec3(1)));
  const corner = (cell: N) => {
    const h = fract(cell.xyx.mul(vec3(0.1031, 0.103, 0.0973)));
    const t = h.add(dot(h, h.yzx.add(33.33)));
    const hash = fract(t.xxy.add(t.yzz).mul(t.zyx));
    const unit = normalize(vec2(1, hash.z.sub(0.5).mul(rotation * 2)));
    const scale = hash.x.mul(0.438).add(0.781);
    const local = q.sub(vec2(cell.x.add(cell.y.mul(0.5)), cell.y.mul(0.866025404)).div(1.48));
    const spin = (v: N) => vec2(unit.x.mul(v.x).sub(unit.y.mul(v.y)), dot(unit.yx, v)).mul(scale);
    const uv = spin(local).add(hash.xy);
    const read = (map: Texture, shift: N, dx: N, dy: N) => texture(map, shift ? uv.add(spin(shift)) : uv).grad(spin(dx), spin(dy));
    const project = (n: N) => {
      const v = n.xy.sub(0.5);
      return vec4(vec2(dot(unit, v), unit.x.mul(v.y).sub(unit.y.mul(v.x))).add(0.5), n.zw);
    };
    return { read, project };
  };
  const { If } = TSLmod as N;
  const a = corner(base.add(upper)), b = corner(base.add(vec2(1, 0))), c = corner(base.add(vec2(0, 1)));
  const blend = (x: N, y: N, z: N, weight: N) => x.mul(weight.x).add(y.mul(weight.y)).add(z.mul(weight.z));
  const dx = dFdx(q), dy = dFdy(q);
  return {
    // POM uses a fixed triangle during the short march. The offset is in the
    // original tangent plane, so this works with rotated/scaled patches too.
    // Explicit `.grad()` lets us skip negligible barycentric corners (< 0.002) with zero visual loss.
    height(map: Texture, offset: N, ddx: N, ddy: N) {
      const acc = float(0).toVar();
      If(weights.x.greaterThan(0.002), () => { acc.addAssign(a.read(map, offset, ddx, ddy).a.mul(weights.x)); });
      If(weights.y.greaterThan(0.002), () => { acc.addAssign(b.read(map, offset, ddx, ddy).a.mul(weights.y)); });
      If(weights.z.greaterThan(0.002), () => { acc.addAssign(c.read(map, offset, ddx, ddy).a.mul(weights.z)); });
      return acc;
    },
    sample(set: TexSet, offset?: N) {
      const ma = a.read(set.map, offset, dx, dy), mb = b.read(set.map, offset, dx, dy), mc = c.read(set.map, offset, dx, dy);
      // Let the high parts of the stone cross the patch boundary. Keep all
      // material channels, including a glowing seam, on that same boundary.
      const biased = weights.mul(vec3(ma.a, mb.a, mc.a).add(0.34));
      const mixW = biased.div(dot(biased, vec3(1)));
      const { Fn } = TSLmod as N;
      // Skip negligible barycentric corners (bary^3 <= 0.002 covers ~35 % of each patch triangle); hoist grads for WGSL.
      const normal = Fn(() => {
        const gx = dx.toVar(), gy = dy.toVar(), acc = vec4(0).toVar();
        If(mixW.x.greaterThan(0.002), () => { acc.addAssign(a.project(a.read(set.normalMap, offset, gx, gy)).mul(mixW.x)); });
        If(mixW.y.greaterThan(0.002), () => { acc.addAssign(b.project(b.read(set.normalMap, offset, gx, gy)).mul(mixW.y)); });
        If(mixW.z.greaterThan(0.002), () => { acc.addAssign(c.project(c.read(set.normalMap, offset, gx, gy)).mul(mixW.z)); });
        return acc;
      })();
      const emission = set.emissiveMap;
      const emNode = emission ? Fn(() => {
        const gx = dx.toVar(), gy = dy.toVar(), acc = vec3(0).toVar();
        If(mixW.x.greaterThan(0.002), () => { acc.addAssign(a.read(emission, offset, gx, gy).rgb.mul(mixW.x)); });
        If(mixW.y.greaterThan(0.002), () => { acc.addAssign(b.read(emission, offset, gx, gy).rgb.mul(mixW.y)); });
        If(mixW.z.greaterThan(0.002), () => { acc.addAssign(c.read(emission, offset, gx, gy).rgb.mul(mixW.z)); });
        return acc;
      })() : undefined;
      return {
        albedo: blend(ma, mb, mc, mixW), normal, emission: emNode,
      };
    },
  };
}

// Mineral tints in linear light, not baked shadows. Every world has its own
// silt / exposed substrate contrast. Masks in metres survive joins in the road mesh.
const weathering: Record<DetailKind, [number, number, number]> = {
  regolith: [0.42, 0.466, 0.624],
  dunes: [0.55, 0.381, 0.284], beach: [0.63, 0.537, 0.417], humus: [0.426, 0.654, 0.31],
  lava: [0.863, 0.412, 0.266], crystal: [0.439, 0.421, 0.856], grit: [0.485, 0.524, 0.612],
  sastrugi: [0.554, 0.737, 0.862],
};

export function deposits(macro: Texture, xz: N, kind: DetailKind, height: N, relief: N) {
  const streak = kind === 'dunes' || kind === 'beach' || kind === 'sastrugi';
  const axis = vec2(xz.x.mul(0.936).add(xz.y.mul(0.352)), xz.y.mul(0.936).sub(xz.x.mul(0.352)));
  const basin = texture(macro, xz.mul(0.0083));
  const bars = texture(macro, axis.mul(streak ? vec2(0.021, 0.082) : vec2(0.046, 0.058)).add(basin.rg.mul(0.228)));
  const fine = texture(macro, axis.mul(streak ? vec2(0.13, 0.388) : vec2(0.21, 0.179)).add(bars.rg.mul(0.236)));
  const hollow = oneMinus(height).mul(0.189).add(basin.r.mul(0.364)).add(bars.g.mul(0.315)).add(fine.g.mul(0.132));
  const layer = smoothstep(0.494, 0.694, hollow);
  const seam = smoothstep(0.702, 0.946, fine.b).mul(smoothstep(0.38, 0.72, bars.r));
  const substrate = weathering[kind];
  const tone = mix(vec3(1), vec3(...substrate), layer);
  const wash = clamp(float(0.943).add(basin.g.sub(0.5).mul(0.48)).add(bars.r.sub(0.5).mul(0.436))
    .add(fine.r.sub(0.5).mul(0.182)).sub(seam.mul(0.226)), 0.517, 1.287);
  return { tone: mix(vec3(1), tone.mul(wash), relief), bed: layer.mul(relief), drift: bars.rg.sub(0.5) };
}