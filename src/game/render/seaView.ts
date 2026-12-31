// ===== What lies behind the glass of a sea tube (plan steps 2PA and 2PB, 2026-12-31) =====
// The pane is opaque, and until now it carried a flat picture: two noise patterns and dark ellipses. Nothing moved against anything else, so at 110 m/s the
// sea was a blue wall. Now the look goes on behind the glass: every ray is followed through planes beside the road, and what it meets has its own distance.
//   from near to far: grains adrift, kelp, swarms of fish, the drowned town with a few windows still lit, a great ray gliding past, more of the town;
//   below: the bed of the sea with nets of light on it, above: the surface, bright where the sky shows through.
// Water takes the red first: behind 8 m nothing is red any more. Town, animals and plants are our own designs (domes as in tools/blender/gezeiten.py).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import type { Sample } from '../trackBuilder';
import { DAYLIGHT } from './glacier';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, asin, attribute, cameraPosition, clamp, dot, exp, float, floor, fract, fwidth, length, max, min, mix, normalize, oneMinus, positionWorld, pow, select, sign, sin, smoothstep, sqrt, texture, time, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** the bed of the sea lies this far below the road of the tube, metres */
const BED = -7.5;
/** how fast water swallows red, green and blue, per metre */
const DIM = [0.052, 0.0125, 0.0082] as const;

/** For every corner of a tube's shell: direction of the road (x, z), metres beside its middle, height of the road · half width of the tube. */
export function seaWays(g: THREE.BufferGeometry, S: Sample[], shoulder: number) {
  const P = g.attributes.position as THREE.BufferAttribute, U = g.attributes.uv as THREE.BufferAttribute, way = new Float32Array(P.count * 4), half = new Float32Array(P.count);
  for (let v = 0; v < P.count; v++) {
    const at = U.getX(v) * 15; let a = 0, b = S.length - 1; while (a < b) { const m = (a + b) >> 1; if (S[m].s < at - 0.01) a = m + 1; else b = m; }
    const s = S[a]; way.set([s.tx, s.tz, (P.getX(v) - s.x) * s.rx + (P.getZ(v) - s.z) * s.rz, s.y + s.ramp], v * 4); half[v] = s.hw + shoulder;
  }
  g.setAttribute('aWay', new THREE.BufferAttribute(way, 4)); g.setAttribute('aHalf', new THREE.BufferAttribute(half, 1));
}

const h1 = (n: N): N => fract(sin(n.mul(127.1).add(3.7)).mul(43758.5453));
const h2 = (a: N, b: N): N => fract(sin(a.mul(127.1).add(b.mul(311.7))).mul(43758.5453));
/** the net of light that waves throw: two noises against each other, thin and bright where they agree */
const net = (p: N): N => { const m = macroTexture(), a = texture(m, p.mul(0.043).add(vec2(time.mul(0.016), time.mul(0.011)))).r, b = texture(m, p.mul(0.057).sub(vec2(time.mul(0.013), time.mul(-0.017)))).g; return pow(oneMinus(clamp(abs(a.sub(b)).mul(5.2), 0, 1)), 3.2); };

/** A row of drowned houses. `x` metres along, `y` metres above the bed, `k` = size. Returns the light it throws back, how much of the picture it covers, and the light of its windows. */
const town = Fn(([x, y, seed, k, night]: N[]) => {
  const wide = k.mul(31), cell = floor(x.div(wide)), u = x.sub(cell.add(0.5).mul(wide)).toVar(), a = h2(cell, seed).toVar(), b = h2(cell, seed.add(5.3)).toVar(), c = h2(cell, seed.add(9.1)).toVar(), px = max(fwidth(x), 0.02).toVar();
  const r = k.mul(a.mul(5.5).add(6)), mid = b.sub(0.5).mul(wide).mul(0.3), drum = k.mul(c.mul(5).add(1.5)), high = r.mul(b.mul(0.45).add(0.72)), q = clamp(u.sub(mid).div(r), -1, 1).toVar(), up = y.sub(drum).toVar();
  const vault = high.mul(sqrt(max(oneMinus(q.mul(q)), 0))), broken = smoothstep(0.62, 0.7, a).mul(texture(macroTexture(), vec2(u, y).mul(0.031)).r.sub(0.36)).mul(9).mul(k); // (some have fallen in)
  const dome = smoothstep(px.negate(), px, vault.sub(max(broken, 0)).sub(up)).mul(oneMinus(smoothstep(r.sub(px), r.add(px), abs(u.sub(mid)))));
  // a slender tower like a snail's shell beside it, wider below, with a walk round it every few metres
  const foot = select(b.greaterThan(0.5), float(-1), float(1)).mul(wide).mul(0.36), tall = k.mul(a.mul(15).add(9)), taper = k.mul(1.9).mul(oneMinus(y.div(tall).mul(0.8))), walk = smoothstep(0.8, 0.95, fract(y.div(k.mul(3.4)))).mul(k).mul(0.55);
  const tower = oneMinus(smoothstep(px.negate(), px, abs(u.sub(foot)).sub(taper).sub(walk))).mul(oneMinus(smoothstep(tall.sub(0.4), tall, y))).mul(smoothstep(0.25, 0.3, c));
  // ribs over the dome, courses round it, growth that hangs from its rim
  const lon = asin(q).mul(3.6), rib = oneMinus(smoothstep(0.03, 0.11, abs(fract(lon).sub(0.5)))).mul(dome), row = floor(y.div(k.mul(2.3))), col = floor(lon.mul(2)), pane = vec2(fract(lon.mul(2)).sub(0.5), fract(y.div(k.mul(2.3))).sub(0.5));
  const lit = smoothstep(0.7, 0.72, h2(col.add(cell.mul(17)), row.add(seed))).mul(oneMinus(smoothstep(0.15, 0.27, length(pane)))).mul(dome).mul(smoothstep(0.22, 0.34, b)), lamp = smoothstep(0.86, 0.9, h2(row, cell.add(seed))).mul(oneMinus(smoothstep(0.1, 0.4, abs(u.sub(foot)).div(k)))).mul(tower);
  const relief = texture(macroTexture(), vec2(u.mul(0.09), y.mul(0.05))).g, stone = mix(vec3(0.21, 0.25, 0.22), vec3(0.09, 0.15, 0.1), smoothstep(0.4, 0.7, relief)).mul(oneMinus(rib.mul(0.5))).mul(q.mul(0.28).add(0.86));
  return vec4(stone.r.mul(0.34), stone.g.mul(0.42), lit.add(lamp).mul(night.mul(1.2).add(0.9)), max(dome, tower)); // (its stone is dark: what stands in the sea is a shape against the brighter water behind it)
});

/** Blades of kelp that sway with the swell. Returns how much of the picture they cover, and how high on the blade a point lies (0 … 1). */
const kelp = Fn(([x, y, seed]: N[]) => {
  const wide = 0.85, cell = floor(x.div(wide)), a = h2(cell, seed), b = h2(cell, seed.add(2.9)), px = max(fwidth(x), 0.01).toVar(), tall = a.mul(13).add(8.5).toVar(), t = clamp(y.div(tall), 0, 1).toVar();
  const wood = smoothstep(0.4, 0.54, texture(macroTexture(), vec2(cell.mul(wide).mul(0.0061), seed.mul(0.13))).r), sway = sin(time.mul(0.8).add(y.mul(0.32)).add(cell.mul(0.7))).mul(0.34).mul(t).add(b.sub(0.5).mul(0.4));
  const leaf = abs(sin(y.mul(1.9).add(b.mul(20)))).mul(0.2).add(0.035).mul(oneMinus(t.mul(0.7))), off = abs(x.sub(cell.add(0.5).mul(wide)).sub(sway)), fine = oneMinus(smoothstep(0.25, 0.8, px));
  const blade = oneMinus(smoothstep(leaf.sub(px), leaf.add(px), off)).mul(oneMinus(smoothstep(0.94, 1, y.div(tall)))).mul(smoothstep(0, 0.1, y.add(0.4)));
  return vec2(mix(oneMinus(t).mul(0.3), blade, fine).mul(wood).mul(smoothstep(0.18, 0.3, a)), t);
});

/** A swarm: hundreds of small bodies that turn together. Returns (cover, flash of the silver side). */
const swarm = Fn(([x, y, seed]: N[]) => {
  const wide = 47, cell = floor(x.div(wide)), a = h2(cell, seed).toVar(), b = h2(cell, seed.add(3.1)).toVar(), run = select(a.greaterThan(0.5), float(1), float(-1)).toVar(), T = time.add(a.mul(90)).toVar();
  const c = vec2(sin(T.mul(0.17)).mul(13), b.mul(12).add(11.5).add(sin(T.mul(0.31)).mul(1.8))), p = vec2(x.sub(cell.add(0.5).mul(wide)), y).sub(c).toVar(), body = length(p.div(vec2(14, 4.6).mul(b.mul(0.5).add(0.75)))).add(sin(p.x.mul(0.5).add(T.mul(1.3))).mul(0.16)).toVar();
  const g = vec2(p.x.sub(T.mul(run).mul(2.6)), p.y.add(sin(p.x.mul(0.45).add(T.mul(1.7))).mul(0.55))).div(vec2(1.55, 0.7)).toVar(), row = floor(g.y), gx = g.x.add(h1(row).mul(7)).toVar(), id = floor(gx), r = h2(id, row.add(seed)).toVar(), fine = oneMinus(smoothstep(0.35, 0.9, fwidth(x))).toVar();
  const f = vec2(fract(gx).sub(0.5), fract(g.y).sub(0.5).add(r.sub(0.5).mul(0.4))).toVar(), nose = f.x.mul(run).toVar(), trunk = oneMinus(smoothstep(0.75, 1.05, length(vec2(nose.sub(0.05).div(0.27), f.y.div(0.17))))), tail = oneMinus(smoothstep(0.02, 0.05, abs(f.y).sub(clamp(nose.negate().sub(0.2), 0, 0.2).mul(0.75)))).mul(smoothstep(0.2, 0.22, nose.negate())).mul(oneMinus(smoothstep(0.36, 0.38, nose.negate())));
  const there = smoothstep(0, 0.12, oneMinus(body).sub(r.mul(0.55)));
  return vec2(max(trunk, tail).mul(there).mul(fine).add(there.mul(0.22).mul(oneMinus(fine))), pow(sin(T.mul(2.1).add(p.x.mul(0.6)).add(r.mul(2.4))).mul(0.5).add(0.5), 5));
});

/** The panes of a sea tube. `seaY` = height of the surface. Geometry: `seaWays`. */
export function seaView(seaY: number): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.name = 'Seeblick';
  const way = attribute('aWay', 'vec4'), half = attribute('aHalf', 'float'), along = normalize(vec3(way.x, 0, way.y)), right = normalize(vec3(way.y.negate(), 0, way.x));
  const V = normalize(positionWorld.sub(cameraPosition)), across = dot(V, right), side = sign(across), s0 = uv().x.mul(15), y0 = positionWorld.y.sub(way.w);
  /** metres along the ray from the pane to the plane `d` metres beside the tube */
  const reach = (d: number): N => half.add(d).sub(way.z.mul(side)).div(max(abs(across), 0.035));
  m.colorNode = Fn(() => {
    const night = smoothstep(0, 0.74, oneMinus(clamp(DAYLIGHT, 0, 1))).toVar(), day = mix(float(1), float(0.032), night).toVar(), top = float(seaY).sub(way.w).toVar(), va = dot(V, along).toVar(), vy = V.y.toVar();
    const left = (t: N): N => exp(vec3(...DIM).mul(t.negate())), deep = clamp(top.sub(y0).div(46), 0, 1).toVar();
    // open water: light from above, night from below
    const water = mix(mix(vec3(0.014, 0.17, 0.235), vec3(0.003, 0.038, 0.088), smoothstep(-0.35, 0.5, vy.negate().add(deep.mul(0.45)))), vec3(0.055, 0.42, 0.46), smoothstep(0.12, 0.95, vy).mul(oneMinus(deep.mul(0.6)))).mul(day).mul(mix(vec3(1), vec3(0.6, 0.78, 1.5), night)).toVar(), col = vec3(water).toVar(), end = float(260).toVar();
    If(vy.lessThan(-0.012), () => { // the bed: rippled sand, rocks, and the net of light
      const t = float(BED).sub(y0).div(vy).toVar(); If(t.greaterThan(0).and(t.lessThan(240)), () => {
        const p = vec2(s0.add(va.mul(t)), way.z.add(across.mul(t))).toVar(), n = texture(macroTexture(), p.mul(0.019)).toVar(), ripple = sin(p.x.mul(2.3).add(n.r.mul(16)).add(p.y.mul(0.8))).mul(0.5).add(0.5), stone = smoothstep(0.55, 0.62, n.g), sand = mix(vec3(0.36, 0.35, 0.28).mul(ripple.mul(0.24).add(0.8)), vec3(0.09, 0.11, 0.08), stone);
        const lamp = net(p).mul(exp(top.sub(BED).mul(-0.022))).mul(2.6).add(0.55).mul(day); col.assign(mix(water, sand.mul(lamp).mul(vec3(0.42, 0.86, 0.9)), left(t))); end.assign(t); });
    });
    If(vy.greaterThan(0.03), () => { // the surface from below: a bright window straight above, a rippling mirror beside it
      const t = top.sub(y0).div(vy).toVar(); If(t.greaterThan(0).and(t.lessThan(240)), () => { const p = vec2(s0.add(va.mul(t)), way.z.add(across.mul(t))); col.addAssign(left(t).mul(exp(t.mul(-0.021))).mul(mix(vec3(0.1, 0.3, 0.32), vec3(0.5, 0.78, 0.76), smoothstep(0.52, 0.8, vy))).mul(net(p.mul(1.7)).mul(1.25).add(smoothstep(0.55, 0.85, vy).mul(0.42))).mul(day)); });
    });
    const at = (t: N): N => vec2(s0.add(va.mul(t)), y0.add(vy.mul(t)));
    /** lays something over what lies behind it, seen through `t` metres of water */
    const lay = (t: N, colour: N, cover: N) => { const w = left(t); col.assign(mix(col, colour.mul(w).add(water.mul(oneMinus(w))), cover)); };
    for (const [d, k, seed, hill] of [[92, 2.9, 4.3, 5], [34, 1.55, 1.7, 1.5]] as const) { const t = reach(d).toVar(); If(t.greaterThan(0).and(t.lessThan(end)).and(t.lessThan(250)), () => {
      const p = at(t).toVar(), q = town(p.x, p.y.sub(BED + hill), float(seed), float(k), night).toVar(); lay(t, vec3(q.x, q.y, q.y).mul(net(vec2(p.x, p.y.mul(1.4))).mul(1.5).add(0.6)).mul(day), q.w); col.addAssign(vec3(1.05, 0.5, 0.15).mul(q.z).mul(q.w).mul(left(t.mul(0.24)))); }); // (light of a window: it would be green out there. A little of its warmth is left)
      if (d === 92) { // the great ray, once in 260 m: wings that beat slowly, a tail like a thread
        const r = reach(56).toVar(); If(r.greaterThan(0).and(r.lessThan(end)), () => {
          const g = at(r).toVar(), x = g.x.add(time.mul(3.4)).toVar(), cell = floor(x.div(260)), a = h1(cell), u = x.sub(cell.add(0.5).mul(260)).div(14).toVar(), w = abs(u), beat = sin(time.mul(0.9).add(a.mul(9))).mul(0.2).mul(w.mul(w)), v = g.y.sub(a.mul(12).add(12)).div(14).sub(beat).sub(oneMinus(w).mul(0.06)).toVar();
          const wing = oneMinus(smoothstep(0, 0.035, abs(v).sub(pow(max(oneMinus(w), 0), 1.35).mul(0.17)))).mul(oneMinus(smoothstep(0.97, 1, w))), tail = oneMinus(smoothstep(0.004, 0.016, abs(v.add(0.05).add(sin(u.mul(3).add(time)).mul(0.03))))).mul(smoothstep(-2.1, -2, u)).mul(oneMinus(smoothstep(-0.2, -0.1, u)));
          lay(r.mul(0.55), vec3(0.012, 0.04, 0.055).mul(day), max(wing, tail).mul(0.86)); }); }
    }
    // sun that falls in through the waves: beams that lean, and drift with the swell
    const beam = (t: N, k: number) => { const p = at(t), q = p.x.add(p.y.mul(0.55)), a = texture(macroTexture(), vec2(q.mul(0.0125).add(time.mul(0.0021)), time.mul(0.0043).add(k))).r, b = texture(macroTexture(), vec2(q.mul(0.047).sub(time.mul(0.006)), float(k * 3.1))).g; col.addAssign(vec3(0.05, 0.2, 0.21).mul(smoothstep(0.5, 0.8, a.mul(0.62).add(b.mul(0.5)))).mul(exp(top.sub(p.y).mul(-0.06))).mul(left(t.mul(0.6))).mul(oneMinus(smoothstep(35, 120, t))).mul(day)); };
    beam(reach(40), 0.3);
    for (const [d, seed] of [[23, 7.7], [10, 3.3]] as const) { const t = reach(d).toVar(); If(t.greaterThan(0).and(t.lessThan(end)).and(t.lessThan(150)), () => {
      const p = at(t).toVar(), q = swarm(p.x, p.y.sub(BED), float(seed)).toVar(); lay(t, mix(vec3(0.02, 0.06, 0.08), vec3(0.66, 0.86, 0.88), q.y).mul(day).add(vec3(0.05, 0.42, 0.5).mul(night).mul(q.y)), q.x); // (at night they stir up what glows in the water)
      const w = reach(d === 23 ? 15 : 4.5).toVar(); If(w.greaterThan(0).and(w.lessThan(end)), () => { const g = at(w).toVar(), z = kelp(g.x, g.y.sub(BED), float(seed)).toVar(); lay(w, mix(vec3(0.028, 0.045, 0.016), vec3(0.2, 0.24, 0.07), z.y).mul(day), z.x.mul(0.94)); }); }); }
    beam(reach(10), 0.7);
    { // grains adrift, close to the glass: they tell the speed
      const p = at(reach(3.2)).toVar(), g = vec2(p.x.add(time.mul(0.3)), p.y.sub(time.mul(0.12))).div(1.35), id = floor(g), r = h2(id.x, id.y), f = fract(g).sub(0.5).add(vec2(r.sub(0.5), h2(id.y, id.x).sub(0.5)).mul(0.7)); col.addAssign(vec3(0.3, 0.62, 0.62).mul(oneMinus(smoothstep(0.008, 0.034, length(f)))).mul(smoothstep(0.55, 0.6, r)).mul(day.mul(0.5).add(night.mul(0.2)))); }
    // the pane itself: algae creep up from the sill, the seams between the sheets are dark
    const film = texture(macroTexture(), vec2(s0.mul(0.031), y0.mul(0.06))).g, creep = smoothstep(0.5, 0.85, film.add(oneMinus(smoothstep(1.5, 9, y0)).mul(0.42)).sub(0.12)), seam = oneMinus(smoothstep(0.03, 0.09, abs(fract(s0.div(6)).sub(0.5)).mul(6))).mul(oneMinus(smoothstep(0.2, 0.7, fwidth(s0))));
    col.assign(mix(col, vec3(0.05, 0.13, 0.075).mul(day.mul(0.8).add(0.08)), creep.mul(0.45))); col.mulAssign(oneMinus(seam.mul(0.55)));
    return vec4(min(col, vec3(6)), 1);
  })();
  // motion vectors follow what is SEEN, not the pane that rushes past: otherwise the town smears (prepass.ts)
  m.userData.seen = positionWorld.add(V.mul(clamp(reach(30), 0, 160)));
  return m;
}
