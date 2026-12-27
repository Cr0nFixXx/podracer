// ===== Rafts of crust on molten rock (plan step 2E, point 5) =====
// A lava lake cools from above: a skin forms, breaks into rafts that drift with the melt, and where two of them part the light comes out.
// The rafts are cells whose centres wander, so the seams between them open and close on their own instead of being a picture that slides.
// Everything is worked out in the shader from the place on the lake, without a texture of its own (a lit material may bind 16).
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, clamp, dot, exp, float, floor, fract, length, max, mix, oneMinus, sin, smoothstep, struct, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** (WGSL knows neither the power of a negative number nor a smoothstep that runs backwards) */
const bell = (x: N, w: number): N => { const v = x.div(w).toVar(); return exp(v.mul(v).negate()); }, fall = (from: N | number, to: N | number, x: N): N => oneMinus(smoothstep(from, to, x));

/** Mean size of a raft (m), how far its centre wanders (share of that) and how fast (rad/s): a seam opens within half a minute. */
export const RAFT = 15, WANDER = 0.36, PACE = 0.11;
/** Half width of a seam (m): where the crust is whole … in open melt. */
export const SEAM: [number, number] = [0.14, 2.9];
/** Bubbles: size of a cell with one of them (m) and the largest dome. */
const BUBBLE = 6.5, DOME = 0.85;

/** Three numbers 0 … 1 for a cell; no sine, so that every card draws the same rafts. */
const dice = (cell: N): N => { const h = fract(cell.xyx.mul(vec3(0.1031, 0.103, 0.0973))), t = h.add(dot(h, h.yzx.add(33.33))); return fract(t.xxy.add(t.yzz).mul(t.zyx)); };

const Rafts = struct({ edge: 'float', away: 'vec2', id: 'vec3', pair: 'float' });
/** The raft a point (m) lies on: `edge` = metres to the nearest seam, `away` = unit vector towards it, `id` = the dice of the raft, `pair` = a
 *  number both rafts of that seam agree on, so that the seam has one width from either side. Two looks at nine cells: the first finds the
 *  raft, the second the seam. (Only the two nearest centres are not enough: the distance jumps where a third raft comes close.) */
export const raftAt: N = Fn(([p, clock]: N[]) => {
  const q = p.div(RAFT).toVar(), base = floor(q).toVar(), f = fract(q).toVar();
  const spot = (o: N, h: N): N => o.add(0.5).add(sin(clock.mul(h.zx.mul(0.7).add(0.65)).mul(PACE).add(h.xy.mul(6.2832))).mul(WANDER)).sub(f);
  const nine = (i: N): N => { const k = float(i), row = floor(k.div(3)); return vec2(k.sub(row.mul(3)).sub(1), row.sub(1)); };
  const own = vec2(9).toVar(), cell = vec2(0).toVar(), id = vec3(0).toVar(), best = float(99).toVar();
  Loop({ start: 0, end: 9, name: 'i' }, ({ i }: { i: N }) => { const o = nine(i).toVar(), h = dice(base.add(o)).toVar(), r = spot(o, h).toVar(), d = dot(r, r).toVar(); If(d.lessThan(best), () => { best.assign(d); own.assign(r); cell.assign(o); id.assign(h); }); });
  const edge = float(99).toVar(), away = vec2(1, 0).toVar(), pair = float(0).toVar();
  Loop({ start: 0, end: 9, name: 'j' }, ({ j }: { j: N }) => {
    const o = cell.add(nine(j)).toVar(), h = dice(base.add(o)).toVar(), across = spot(o, h).sub(own).toVar(), far = length(across).toVar();
    If(far.greaterThan(0.001), () => { const n = across.div(far).toVar(), d = dot(own.add(across.mul(0.5)), n).toVar(); If(d.lessThan(edge), () => { edge.assign(d); away.assign(n); pair.assign(fract(h.x.add(id.x).mul(3.7))); }); });
  });
  return Rafts(edge.mul(RAFT), away, id, pair);
});

const Bubble = struct({ slope: 'vec2', heat: 'float', skin: 'float' });
/** One dome of gas per cell: it swells under the skin, tears and leaves a ring of light. `heat` is what it adds, `skin` how dark its film is. */
export const bubbleAt: N = Fn(([p, clock]: N[]) => {
  const q = p.div(BUBBLE).toVar(), cell = floor(q).toVar(), h = dice(cell.add(71.3)).toVar(), turn = clock.div(h.z.mul(7).add(5)).add(h.x).toVar();
  // (another place for every bubble of a cell)
  const place = dice(cell.add(floor(turn).mul(17.13))).xy.mul(0.6).add(0.2), r = fract(q).sub(place).mul(BUBBLE).toVar(), d = length(r).toVar(), age = fract(turn).toVar();
  const size = float(DOME).mul(h.y.mul(0.6).add(0.4)), grown = size.mul(smoothstep(0.28, 0.8, age)).toVar(), whole = fall(0.8, 0.82, age).mul(smoothstep(0.28, 0.34, age));
  const inside = fall(grown.mul(0.86), grown.add(1e-3), d).mul(whole).toVar(), burst = clamp(age.sub(0.81).div(0.19), 0, 1).toVar();
  const ring = bell(d.sub(size.mul(burst.mul(2.6).add(0.4))), 0.16).mul(oneMinus(burst)).mul(smoothstep(0, 0.04, burst));
  return Bubble(r.div(max(grown, 0.05)).mul(inside).mul(0.95), ring.add(bell(d.sub(grown), 0.07).mul(whole).mul(0.45)), inside);
});

/** Light of melt at `heat` 0 … 1 (about 700 … 1,250 °C): a red that is nearly dark, orange, yellow. The hottest melt is brighter, not whiter.
 *  (Red falls off fast: at half heat it kept so much of it that whole lakes were one red field by day, plan step 2N.) */
export const MELT = [2.05, 3.1, 0.4, 6.4, 0.055] as const;
export const meltLight = (heat: N): N => { const h = clamp(heat, 0.001, 1); return vec3(h.pow(MELT[0]), h.pow(MELT[1]).mul(MELT[2]), h.pow(MELT[3]).mul(MELT[4])).mul(h.mul(h).mul(1.2).add(0.42)); };
/** the same sum in plain numbers, for tests and lamps */
export const meltColour = (h: number): [number, number, number] => { const k = 1.2 * h * h + 0.42; return [h ** MELT[0] * k, h ** MELT[1] * MELT[2] * k, h ** MELT[3] * MELT[4] * k]; };

export interface CrustInput {
  /** place on the lake, already carried along with the melt (m) */ at: N; clock: N;
  /** 0 a closed lid … 1 open melt with single rafts */ open: N;
  /** metres a pixel covers */ pixel: N;
  /** 0 … 1: how much structure the melt shows between the rafts, from the caller's textures */ stir: N;
  /** 0 … 1: fine cracks inside a raft, from the caller's textures */ cracks: N;
  /** 0 … 1: scraps of skin on the melt, and the bright lines between them, from the caller's textures */ scraps: N; lines: N;
  /** 0 … 1: melt a pod has laid bare; 0 without one */ torn: N;
}
/** Heat 0 … 1, how much raft there is, and the slopes of lips, tilted rafts and bubbles. */
export function crust(c: CrustInput): { /** light of the crust and the melt, without what a pod has torn open */ light: N; heat: N; raft: N; slope: N; tone: N } {
  const cell = raftAt(c.at, c.clock).toVar(), edge = cell.get('edge'), away = cell.get('away'), id = cell.get('id'), pair = cell.get('pair');
  const pop = bubbleAt(c.at, c.clock).toVar();
  // Seams differ: most are welded shut and glow dimly, some gape. In open melt all of them are wide, and the rim of a raft is ragged.
  const gape = smoothstep(0.45, 1, pair).toVar(), half = mix(float(SEAM[0]), float(SEAM[1]), c.open.mul(c.open)).mul(gape.mul(1.5).add(0.3)).add(gape.mul(gape).mul(0.55)).toVar();
  const rim = edge.sub(half).add(c.stir.sub(0.5).mul(half.mul(0.9).add(0.35))).toVar();
  const soft = max(c.pixel.mul(0.75), 0.05), raft = smoothstep(soft.negate(), soft, rim).mul(oneMinus(c.torn)).toVar();
  // far away seams are finer than a pixel: their light becomes an even glow instead of glitter
  const seen = fall(RAFT * 0.1, RAFT * 0.5, c.pixel).toVar();
  // melt grows a dark film within seconds, fresh light only comes up in streaks and where a bubble has torn it
  const live = max(gape, c.open), bare = smoothstep(0.34, 0.66, c.stir), melt = clamp(mix(bare.mul(0.5).add(0.26), float(0.05), c.scraps.mul(oneMinus(bare.mul(0.55)))).add(c.lines.mul(bare.mul(0.4).add(0.34))).add(live.mul(0.06)).add(pop.get('heat').mul(0.55)).sub(pop.get('skin').mul(0.3)), 0, 1);
  const warmth = exp(max(rim, 0).negate().div(id.z.mul(0.8).add(0.3))).mul(live.mul(0.4).add(0.2)), veins = c.cracks.mul(exp(max(rim, 0).mul(-0.8))).mul(id.y.mul(0.5).add(0.14));
  const heat = mix(melt, clamp(max(warmth, veins), 0, 0.7), raft).toVar(), light = mix(vec3(0.25, 0.079, 0.009).mul(c.open.mul(c.open).mul(0.6).add(0.045)), meltLight(heat), seen);
  // the lip of a raft is pushed up where it rubs against the next one
  const lip = bell(rim.sub(0.34), 0.26).mul(raft).mul(rim.sub(0.34)).mul(5.2);
  const slope = away.mul(lip).add(id.xy.sub(0.5).mul(0.085).mul(raft)).add(pop.get('slope').mul(oneMinus(raft))).mul(seen);
  return { light, heat, raft: raft.mul(seen), slope, tone: id.y };
}
