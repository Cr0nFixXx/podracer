// ===== Rock that stays sharp at every distance (2LZC, 2026-12-29, Issue #37) =====
// A picture of rock laid on at one size is sharp from one distance only. From two hundred metres a pixel meets a dozen texels of it: what arrives is their
// mean, a grey blur, and further out the repeat of the picture. Rock looks alike at every size, so here the picture grows with the distance and a pixel always
// meets about one texel. Two sizes, one twice the other, hand over by their height: joints and edges stay hard while one replaces the other.
// Binds no texture of its own. Read with gradients: the size jumps from one pixel to the next, the picture must not.
import * as TSLmod from 'three/tsl';
import type { TexSet } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dFdx, dFdy, exp2, float, floor, fract, int, length, log2, max, mix, normalize, positionView, positionWorld, pow, smoothstep, texture, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface Crag { /** colour, linear */ col: N; /** height as the set packs it */ h: N; /** relief as a tilt in the world, to be added to the normal */ lean: N; rough: N; /** how far the finished face looks up: ledges do, though the hillside is steep */ up: N }

/** Metres one picture covers for an eye `SHARP` metres away: 1024 texels on about 900 pixels of a full-HD screen. */
export const CRAG_TILE = 19, CRAG_SHARP = 15;
/** Doublings: two sizes finer for a wall one passes, six coarser for a summit a kilometre away (1.2 km to a picture) */
const FINEST = -2, COARSEST = 6;

/** `nW` = normal of the mesh (world), `lift` = how deep the relief reads */
export function crag(set: TexSet, nW: N, lift = 1): Crag {
  const p = positionWorld, far = length(positionView), k = clamp(log2(max(far, 0.5).div(CRAG_SHARP)), FINEST, COARSEST - 0.001).toVar(), k0 = floor(k), t = fract(k);
  // the side a face looks to wins (soft shares put three pictures through each other on every slope of 45 degrees)
  const a = pow(abs(nW), vec3(6)).mul(vec3(1, 0.62, 1)), w = a.div(a.x.add(a.y).add(a.z).add(1e-6)).toVar(), dx = dFdx(p), dy = dFdy(p);
  const read = (key: 'map' | 'normalMap', at: N, gx: N, gy: N): N => { const q = texture(set[key], at); return (set.layer === undefined ? q : q.depth(int(set.layer))).grad(gx, gy); };
  const size = (kk: N) => {
    const s = exp2(kk.negate()).div(CRAG_TILE).toVar(), off = vec2(0.377, 0.613).mul(kk), g = s.mul(0.82); // (gradients a little short: one step sharper than the filter alone would choose)
    const take = (key: 'map' | 'normalMap') => [read(key, p.zy.mul(s).add(off), dx.zy.mul(g), dy.zy.mul(g)), read(key, p.xz.mul(s).add(off), dx.xz.mul(g), dy.xz.mul(g)), read(key, p.xy.mul(s).add(off), dx.xy.mul(g), dy.xy.mul(g))];
    const [cx, cy, cz] = take('map'), [nx, ny, nz] = take('normalMap'), d = (v: N) => v.xy.mul(2).sub(1);
    // a height above the plane it was laid on: its slope along the two axes of that plane, whichever way the face looks
    const lean = vec3(0, d(nx).y, d(nx).x).mul(w.x).add(vec3(d(ny).x, 0, d(ny).y).mul(w.y)).add(vec3(d(nz).x, d(nz).y, 0).mul(w.z));
    return { c: cx.mul(w.x).add(cy.mul(w.y)).add(cz.mul(w.z)).toVar(), n: vec4(lean, nx.a.mul(w.x).add(ny.a.mul(w.y)).add(nz.a.mul(w.z))).toVar() };
  };
  const one = size(k0), two = size(k0.add(1)), over = smoothstep(0.34, 0.66, t.add(two.c.a.sub(one.c.a).mul(0.55))).toVar();
  const c = mix(one.c, two.c, over), n = mix(one.n, two.n, over), lean = n.xyz.mul(lift).toVar();
  return { col: c.rgb, h: c.a, lean, rough: n.a, up: clamp(normalize(nW.add(lean.mul(1.15))).y, float(0), float(1)) };
}
