// ===== Fog that lies somewhere, and the front of a storm (plan step 1L, points 6 and 3) =====
// The haze of a world (atmosphere.ts) is the same at every place. What this file adds is not:
//  - FOG BODIES: mist in a dip of the road and on a canyon floor, dust that hangs before a tunnel mouth, vapour over a lake, spray at the foot
//    of a fall. Each is a soft ellipsoid whose density falls off like a bell. The light it takes from a view ray has a closed formula, so it
//    costs no march and shows no grain; the shadows in it come from the march of the lit air (airVolume.ts).
//  - The STORM FRONT: a wall of dust, ash or snow behind the upwind edge of the track, walked through in half resolution.
// Looks only. Nothing here touches grip, speed or what the rivals see, and the road stays readable: see `FOG_CAP` and `frontAt`.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { Sample, TrackData } from '../trackBuilder';
import { SURFACES } from '../surfaces';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, clamp, dot, exp, float, interleavedGradientNoise, max, min, mix, oneMinus, pow, rtt, screenCoordinate, screenUV, smoothstep, sqrt, tanh, texture, textureSize, uniform, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type RGB = [number, number, number];

/** Bodies drawn at once: the nearest ones. */
export const FOG_BODIES = 6;
/** All bodies on one ray together hide at most 1 - e^-FOG_CAP of what lies behind them: a rival in the thickest mist stays visible. */
export const FOG_CAP = 0.95;
/** Mist against the haze of the distance: it gathers light from the whole sky, so it stands out bright before dark ground. */
export const MIST_LEVEL = 1.42;
/** Bodies come up between these distances from the eye (m). */
const NEAR = 330, FAR = 470;

export type FogKind = 'dip' | 'canyon' | 'mouth' | 'lake' | 'spray' | 'steam';
export interface FogBody { kind: FogKind; x: number; y: number; z: number; /** half length along `yaw`, half height, half width (m) */ rx: number; ry: number; rz: number; yaw: number; /** how much of the light a ray through the middle loses, along the length, as an optical depth */ thick: number }
/** Share of each kind and tint against the haze of the world. A world without an entry has no air to hold a mist. */
interface Mist { tint: RGB; dip: number; canyon: number; mouth: number; lake: number; spray: number }
const MIST: Record<string, Mist> = {
  desert: { tint: [1.12, 0.95, 0.78], dip: 0.2, canyon: 0.45, mouth: 0.24, lake: 0.3, spray: 0.5 },
  mesa: { tint: [1.18, 0.92, 0.74], dip: 0.2, canyon: 0.5, mouth: 0.24, lake: 0.3, spray: 0.5 },
  ice: { tint: [0.95, 1.02, 1.09], dip: 0.75, canyon: 0.7, mouth: 0.8, lake: 0.6, spray: 0.9 },
  lava: { tint: [0.98, 0.76, 0.64], dip: 0.6, canyon: 0.8, mouth: 0.7, lake: 0.8, spray: 1.1 },
  jungle: { tint: [0.98, 1.02, 0.97], dip: 1, canyon: 0.85, mouth: 0.7, lake: 1, spray: 1.15 },
  aquilaris: { tint: [0.92, 1.02, 1.08], dip: 0.45, canyon: 0.45, mouth: 0.4, lake: 0.7, spray: 1.15 },
  malastare: { tint: [1.0, 1.13, 0.66], dip: 0.75, canyon: 0.65, mouth: 0.6, lake: 1.15, spray: 0.9 },
  crystal: { tint: [0.97, 1.0, 1.04], dip: 0.7, canyon: 0.8, mouth: 0.7, lake: 0.9, spray: 0.9 },
};
export const mistTint = (world: string): RGB => MIST[world]?.tint ?? [1, 1, 1];
/** After a warm rain the land gives the water back (plan step 2OB): its mist swells and lifts off the ground as long as everything is wet and the rain has
 *  gone. Share per world; elsewhere it is too cold, too dry or too windy for it. */
const STEAM: Record<string, number> = { jungle: 1, malastare: 0.4 };
/** 0 … 1: how much the land steams. Nothing while it pours, most right after, over when the road is dry; the cool of the night halves it. */
export function steamOf(world: string, wet: number, rain: number, night: number): number {
  const share = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  return (STEAM[world] ?? 0) * share((wet - 0.1) / 0.45) * (1 - share(rain / 0.5)) * (1 - 0.5 * night);
}

/** Where mist lies on a track. The same track always gets the same bodies: they stand at features of the road, not at random. */
export function fogBodies(td: TrackData, world: string, falls: { x: number; y: number; z: number }[] = []): FogBody[] {
  const M = MIST[world], out: FogBody[] = []; if (!M) return out;
  const add = (kind: Exclude<FogKind, 'steam'>, s: Sample, o: { lat?: number; ahead?: number; up: number; rx: number; ry: number; rz: number; thick: number; y?: number }) => {
    const thick = o.thick * M[kind]; if (thick < 0.05) return;
    out.push({ kind, x: s.x + s.rx * (o.lat ?? 0) + s.tx * (o.ahead ?? 0), y: (o.y ?? s.y + s.ramp) + o.up, z: s.z + s.rz * (o.lat ?? 0) + s.tz * (o.ahead ?? 0), rx: o.rx, ry: o.ry, rz: o.rz, yaw: Math.atan2(s.tz, s.tx), thick });
  };
  const open = (s: Sample) => !s.roof && !s.gap && !s.zeroG && !s.bridge && !s.underpass;
  td.paths.forEach((path, p) => {
    const S = path.samples, n = S.length, at = (i: number) => (path.closed ? S[((i % n) + n) % n] : S[Math.max(0, Math.min(n - 1, i))]);
    // dips: lower than the road 120 m before and behind
    if (p === 0) for (let i = 0, last = -999; i < n; i += 3) {
      const s = S[i]; if (!open(s) || s.lake || i - last < 90) continue;
      const lower = Math.min(at(i - 60).y, at(i + 60).y) - s.y; if (lower < 5) continue;
      let least = true; for (let k = -24; k <= 24 && least; k += 6) if (at(i + k).y < s.y - 0.05) least = false;
      if (least) { add('dip', s, { up: 0.6, rx: 52, ry: 5, rz: s.hw + 24, thick: Math.min(1.7, 0.9 + lower * 0.05) }); last = i; }
    }
    for (let i = 0, run = 0; i < n; i++) {
      const s = S[i], q = at(i + 1);
      // canyon floors, every 100 m of a longer canyon
      run = s.canyon && open(s) && !s.lake ? run + 1 : 0;
      if (run > 20 && run % 50 === 30) add('canyon', s, { lat: ((i * 7919) % 11 - 5) / 5 * s.hw * 0.5, up: 0.5, rx: 40, ry: 5.2, rz: s.hw + 6, thick: 1.15 });
      // tunnel mouths: the air of the mountain meets the air outside
      if (!s.roof !== !q.roof && (path.closed || i + 1 < n)) { const inside = s.roof ? s : q, outside = s.roof ? q : s; if (inside.tun !== 2 && !inside.zeroG && !outside.gap) add('mouth', outside, { ahead: s.roof ? 9 : -9, up: 2.2, rx: 17, ry: Math.min(7, inside.roof * 0.5), rz: outside.hw * 0.95, thick: 0.95 }); }
      // lakes: banks beside the racing line, thin over it
      if (s.lake && SURFACES[s.surf]?.liquid && i % 60 === 30) {
        const side = (i / 60) & 1 ? 1 : -1, far = Math.min(60, 0.5 * ((side > 0 ? s.lakeR : s.lakeL) ?? 40) + 12);
        add('lake', s, { lat: side * (s.hw + far), up: 1.4, y: s.lakeY, rx: 58, ry: 4.6, rz: 32, thick: 2.1 });
        if (i % 120 === 30) add('lake', s, { up: 0.8, y: s.lakeY, rx: 46, ry: 2.6, rz: s.hw + 10, thick: 0.75 });
      }
    }
  });
  // after the rain: swathes that climb out of the forest on both sides of the road, some also across it. They only count while the land steams (`pick`).
  if (STEAM[world]) td.paths.forEach((path, p) => path.samples.forEach((s, i) => {
    if (p || i % 34 !== 11 || !open(s) || s.lake) return; const k = Math.floor(i / 34), side = k & 1 ? 1 : -1, over = k % 5 === 2, lat = over ? 0 : side * (s.hw + 20 + (k * 7919 % 17));
    out.push({ kind: 'steam', x: s.x + s.rx * lat, y: s.y + s.ramp + (over ? 1.5 : 7), z: s.z + s.rz * lat, rx: over ? 30 : 34, ry: over ? 3.4 : 11, rz: over ? s.hw + 14 : 24, yaw: Math.atan2(s.tz, s.tx), thick: (over ? 1.1 : 2.3) * STEAM[world] });
  }));
  for (const f of falls) if (M.spray > 0) out.push({ kind: 'spray', x: f.x, y: f.y + 3.5, z: f.z, rx: 9, ry: 5, rz: 9, yaw: 0, thick: 0.62 * M.spray }); // (it hid the fall it belongs to)
  return out;
}

/** The bodies that count from one eye, each with a share that is 0 at the moment another takes its place. Allocates nothing. */
export class FogPicker {
  private readonly near: { b: FogBody | null; d: number }[] = Array.from({ length: FOG_BODIES + 1 }, () => ({ b: null, d: 1e9 }));
  constructor(readonly bodies: FogBody[]) {}
  pick(eye: { x: number; y: number; z: number }, put: (i: number, b: FogBody | null, share: number) => void, steam = 0) {
    const L = this.near; for (const e of L) { e.b = null; e.d = 1e9; }
    for (const b of this.bodies) {
      if (b.kind === 'steam' && steam < 0.01) continue; // (as the land begins to steam they come nearer from far away, so nothing else goes out at once)
      const d = Math.max(0, Math.hypot(b.x - eye.x, (b.y - eye.y) * 1.5, b.z - eye.z) - Math.max(b.rx, b.rz)) + (b.kind === 'steam' ? (1 - steam) * FAR : 0); if (d >= FAR || d >= L[FOG_BODIES].d) continue;
      let k = FOG_BODIES; while (k > 0 && L[k - 1].d > d) { L[k].b = L[k - 1].b; L[k].d = L[k - 1].d; k--; }
      L[k].b = b; L[k].d = d;
    }
    const next = L[FOG_BODIES].b ? L[FOG_BODIES].d : FAR, ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
    for (let i = 0; i < FOG_BODIES; i++) { const e = L[i]; put(i, e.b, e.b ? ease((FAR - e.d) / (FAR - NEAR)) * ease((next - e.d) / 45) : 0); }
  }
}

/** The bodies as numbers a shader reads. */
export function makeFogBodies() {
  const list = Array.from({ length: FOG_BODIES }, () => ({ at: uniform(new THREE.Vector3()), inv: uniform(new THREE.Vector3(1, 1, 1)), turn: uniform(new THREE.Vector2(1, 0)), k: uniform(0), /** 1 = wisps that stand (steam), 0 = wisps that lie (mist) */ up: uniform(0) }));
  const tint = uniform(new THREE.Color(1, 1, 1)), air = uniform(new THREE.Color(0.5, 0.5, 0.5));
  return {
    /** colour of the mist against the haze, and the light the shade of the mist receives */ tint: tint.value as THREE.Color, air: air.value as THREE.Color,
    set(i: number, b: FogBody | null, share: number, /** 0 … 1: the mist rises */ steam = 0) {
      const l = list[i]; if (!b || share <= 0) { l.k.value = 0; return; }
      l.at.value.set(b.x, b.y + steam * 0.9 * b.ry, b.z); l.inv.value.set(1 / b.rx, 1 / (b.ry * (1 + 1.5 * steam)), 1 / b.rz); l.turn.value.set(Math.cos(b.yaw), Math.sin(b.yaw));
      l.k.value = b.thick * share / (Math.sqrt(Math.PI) * b.rx); l.up.value = b.kind === 'steam' ? 1 : 0;
    },
    /** The picture `c` with the mist in it. `lit` 0 … 1 = how much of the air on the way the sun reaches, `sun` = its light, `mu` = cosine
     *  between the view and the sun, `drift` moves the wisps. */
    lay(c: N, { ro, dir, dist, lit, sun, mu, drift, flash }: { ro: N; dir: N; dist: N; lit: N; sun: N; mu: N; drift: N; flash: N }) {
      const mist = float(0).toVar();
      for (const b of list) If(b.k.greaterThan(0), () => {
        const turn = (v: N): N => vec3(v.x.mul(b.turn.x).add(v.z.mul(b.turn.y)), v.y, v.z.mul(b.turn.x).sub(v.x.mul(b.turn.y))).mul(b.inv);
        const q = turn(ro.sub(b.at)).toVar(), d = turn(dir).toVar(), A = max(dot(d, d), 1e-9).toVar(), mid = dot(q, d).div(A).toVar(), miss = dot(q, q).sub(mid.mul(mid).mul(A)).toVar();
        If(miss.lessThan(5), () => {
          // ∫ exp(-|q + t·d|²) dt from the eye to the surface; the error function as a tanh, its error stays under 2 %
          const root = sqrt(A), bell = (t: N): N => tanh(clamp(t.mul(root).mul(1.2028), -4, 4)), sum = exp(miss.negate()).mul(0.8862).div(root).mul(bell(dist.add(mid)).sub(bell(mid)));
          // wisps: the noise at the place where the ray is deepest in the mist
          const p = ro.add(dir.mul(clamp(mid.negate(), 6, dist))), n = texture(macroTexture(), p.xz.mul(mix(0.0105, 0.027, b.up)).add(vec2(p.y.mul(mix(0.05, 0.0085, b.up)), p.y.mul(mix(-0.035, -0.0125, b.up)))).add(drift.mul(5))).level(0);
          mist.addAssign(sum.mul(b.k).mul(clamp(n.r.mul(1.9).add(n.g.mul(1.1)).sub(0.75), 0.2, 1.9)));
        });
      });
      If(mist.greaterThan(0.003), () => {
        const hide = oneMinus(exp(oneMinus(exp(mist.div(-FOG_CAP))).mul(-FOG_CAP)));
        const glow = pow(max(mu, 0), 5).mul(0.5).add(0.085);
        c.assign(mix(c, air.mul(tint).add(sun.mul(lit).mul(glow)).add(flash.mul(0.5)), hide));
      });
    },
  };
}

// ---------- the front of a storm

/** Height of the wall (m) and how far it stands behind the upwind edge of the track: far away while the weather only turns, close when it is worst.
 *  It never crosses the track, so nobody races blind. */
export const FRONT_TOP = 210, FRONT_NEAR = 330, FRONT_FAR = 1700;
/** Where the wall stands along the wind (`edge` = the lowest value of position · wind on the whole track) at strength 0 … 1. */
export const frontAt = (edge: number, strength: number) => edge - FRONT_NEAR - (FRONT_FAR - FRONT_NEAR) * (1 - Math.min(1, Math.max(0, strength))) ** 1.6;
/** Upwind edge of a track for a wind that blows along (`wx`, `wz`). */
export function upwindEdge(td: TrackData, wx: number, wz: number) { let e = 1e9; for (const p of td.paths) for (const s of p.samples) e = Math.min(e, s.x * wx + s.z * wz); return e; }

const BILLOW = 95, STEPS = 12, DEPTH = 300;

export function makeStormFront(ray: () => { dist: N; ro: N; dir: N }, depthOf: (at: N) => N, sunDir: N, sun: N, temporal: { tick: N }) {
  const on = uniform(0), way = uniform(new THREE.Vector2(1, 0)), at = uniform(-1e5), foot = uniform(0), clock = uniform(0);
  const colour = uniform(new THREE.Color(0.6, 0.45, 0.3)), air = uniform(new THREE.Color(0.5, 0.5, 0.5));
  const march = Fn(() => {
    const out = vec4(0, 0, 0, 1).toVar();
    If(on.greaterThan(0.001), () => {
      const { dist, ro, dir } = ray(), ahead = dot(ro.xz, way).sub(at).toVar(), closing = dot(dir.xz, way).negate().toVar();
      // where the ray enters the billows, and whether it is still low enough there to meet them
      const enter = max(ahead.sub(BILLOW), 0).div(max(closing, 1e-4)).toVar(), seen = min(dist, 60000);
      If(closing.greaterThan(0.012).and(enter.lessThan(seen)).and(ro.y.add(dir.y.mul(enter)).sub(foot).lessThan(FRONT_TOP * 1.45)), () => {
        const span = min(seen.sub(enter), DEPTH / 0.35), dt = min(span, float(DEPTH).div(max(closing, 0.35))).div(STEPS).toVar(), through = float(1).toVar(), light = vec3(0).toVar();
        const jit = interleavedGradientNoise(screenCoordinate.xy.add(temporal.tick.mul(5.588238)));
        const noise = (along: N, high: N, deep: N): N => {
          const a = texture(macroTexture(), vec2(along.mul(0.00105).add(clock.mul(0.004)), high.mul(0.0019).sub(clock.mul(0.007)).add(deep.mul(0.0011)))).level(0);
          const b = texture(macroTexture(), vec2(along.mul(0.0043).sub(clock.mul(0.006)).add(0.37), high.mul(0.0062).sub(clock.mul(0.019)).sub(deep.mul(0.0034)))).level(0);
          return a.r.mul(0.62).add(a.g.mul(0.2)).add(b.r.mul(0.3)).add(b.b.mul(0.14));
        };
        const thick = (p: N): N => { // 0 … 1 how much dust hangs at a place
          const along = dot(p.xz, vec2(way.y, way.x.negate())), high = p.y.sub(foot), deep = at.sub(dot(p.xz, way)), n = noise(along, high, deep);
          const rim = float(FRONT_TOP).mul(n.mul(0.95).add(0.42)), top = oneMinus(smoothstep(rim.mul(0.72), rim, high));
          return smoothstep(0, 46, deep.add(n.mul(2).sub(0.75).mul(BILLOW)).sub(high.mul(0.16))).mul(top).mul(on);
        };
        Loop(STEPS, ({ i }: { i: N }) => {
          const p = ro.add(dir.mul(enter.add(dt.mul(float(i).add(jit))))).toVar(), d = thick(p).toVar();
          If(d.greaterThan(0.01), () => {
            const keep = exp(d.mul(dt).mul(-0.026)), shade = exp(thick(p.add(sunDir.mul(42))).mul(-1.5)), up = clamp(p.y.sub(foot).div(FRONT_TOP), 0, 1);
            light.addAssign(air.mul(mix(float(0.34), float(1), up)).add(sun.mul(shade).mul(0.3)).mul(through.mul(oneMinus(keep)))); through.mulAssign(keep);
          });
        });
        // the far foot of the wall drowns in the haze before it
        out.assign(vec4(light.mul(colour), through));
      });
    });
    return out;
  });
  const rt = rtt(march(), null, null, { resolutionScale: 0.5, depthBuffer: false, type: THREE.HalfFloatType });
  return {
    pass: rt, colour: colour.value as THREE.Color, air: air.value as THREE.Color,
    /** `strength` 0 = no storm: nothing is drawn */
    set(strength: number, wx: number, wz: number, where: number, ground: number, now: number) { on.value = Math.min(1, strength * 4); way.value.set(wx, wz); at.value = where; foot.value = ground; clock.value = now; rt.autoUpdate = strength > 0.001; },
    /** the picture with the wall in it. The half-size wall is brought up without crossing the outline of what stands before it. */
    lay(c: N, dist: N, flash: N) {
      If(on.greaterThan(0.001), () => {
        const texel = vec2(1).div(vec2(textureSize(rt, 0))), sum = vec4(0).toVar(), w = float(1e-4).toVar();
        for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
          const q = screenUV.add(vec2(x, y).mul(texel)), k = exp(depthOf(q).sub(dist).abs().div(dist.mul(0.05).add(1)).negate()).add(1e-3);
          sum.addAssign(rt.sample(q).level(0).mul(k)); w.addAssign(k);
        }
        const s = sum.div(w).toVar(); c.assign(c.mul(s.a).add(s.rgb).add(flash.mul(oneMinus(s.a)).mul(0.6)));
      });
    },
    dispose() { rt.dispose(); },
  };
}
export type StormFront = ReturnType<typeof makeStormFront>;
export type FogBodies = ReturnType<typeof makeFogBodies>;
