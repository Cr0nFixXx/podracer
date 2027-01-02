// ===== What a surface inside a tunnel mirrors and is lit by (plan step 1J) =====
// The surroundings of every material are ONE picture of the sky. Deep in a tunnel a polished engine showed clouds, and wet rock shone blue.
// Here a point inside a tunnel gets the tunnel instead: walls, floor, the row of lamps in the vault and, through the mouth, the sky. The
// room is worked out from the course itself, not captured – it costs no texture (WebGPU allows 16 per material), needs no rendering, and
// the lamps stand where they hang: they slide over the hull as the pod passes under them.
//
// The tube is a straight box in coordinates that follow its bend and its slope, seen from the road under the viewer. A ray from the
// surface is cut with that box (the correction for the size of the room), and what it meets decides the light.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { TUBE_LIFT } from '../courses/moonTube';
import { AISLE, aislesAt, hallOf } from '../courses/moonPlan';
import type { Path } from '../trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, clamp, dot, exp, float, fract, max, min, mix, oneMinus, pmremTexture, positionWorld, renderGroup, select, sign, smoothstep, sqrt, uniform, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Half width of the tube beyond the road (m), as `buildTunnel` makes it, and how far the room is followed along the course. */
export const SHOULDER = 3.4, REACH = 150;
/** Lamps hang every so many samples (world.ts), a sea tube has twice as many. */
const LAMP_EVERY = 12, LAMP_SEA = 6;
/** Half size of a lamp (across, along; m) and how bright it is against the light it throws. */
const LAMP = [0.75, 1.6] as const, LAMP_GLOW = 5.5;

export interface RoomLook { /** average colour of the rock and of the road, linear */ wall: THREE.Color; floor: THREE.Color; /** light of the lamps by kind of tunnel: 1 vault, 2 sea tube, 3 cave, 4 underpass, 5 tube without gravity */ lamp: Record<number, THREE.Color>; /** glow of the water outside a sea tube */ sea: THREE.Color }

/** The stretch of a tunnel around a sample, in metres: what the shader needs to know. Pure, tested in tools/ci/unit.ts. */
export interface RoomShape { x: number; y: number; z: number; tx: number; tz: number; half: number; height: number; /** where the tube begins and ends along the tangent */ back: number; front: number; /** 1 = the end is a mouth, 0 = the tube goes on out of reach */ mouthBack: number; mouthFront: number; bendBack: number; bendFront: number; slopeBack: number; slopeFront: number; lamp: number; every: number; kind: number }
export function roomAt(path: Pick<Path, 'samples'> & { closed?: boolean }, idx: number, spacing: number, near = 60): RoomShape | null {
  const S = path.samples, n = S.length, loop = !!path.closed, wrap = (i: number) => (loop ? ((i % n) + n) % n : i), ok = (i: number) => (loop || (i >= 0 && i < n)) && (S[wrap(i)].roof > 0 || S[wrap(i)].zeroG || !!hallOf(S[wrap(i)]));
  let at = idx; if (!ok(at)) { const far = Math.ceil(near / spacing); let d = 1; for (; d <= far; d++) { if (ok(idx + d)) { at = idx + d; break; } if (ok(idx - d)) { at = idx - d; break; } } if (d > far) return null; }
  const o = S[wrap(at)], most = Math.ceil(REACH / spacing); let a = at, b = at; while (at - a < most && ok(a - 1)) a--; while (b - at < most && ok(b + 1)) b++;
  const mouthBack = ok(a - 1) ? 0 : 1, mouthFront = ok(b + 1) ? 0 : 1;
  // bend and slope from a point some 45 m on (or the end): sideways way = ½ · bend · way²
  const fit = (end: number) => {
    const k = at + Math.sign(end - at) * Math.min(Math.abs(end - at), Math.round(45 / spacing)); if (k === at) return [0, 0];
    const q = S[wrap(k)], dx = q.x - o.x, dz = q.z - o.z, along = dx * o.tx + dz * o.tz, side = dx * o.rx + dz * o.rz; if (Math.abs(along) < 1) return [0, 0];
    return [2 * side / (along * along), (q.y - o.y) / along];
  };
  const [bendBack, slopeBack] = fit(a), [bendFront, slopeFront] = fit(b), step = o.tun === 2 ? LAMP_SEA : LAMP_EVERY;
  // the row of lamps is counted from where the tube begins, which may lie out of reach
  let start = a; if (!mouthBack) { let g = 0; while (ok(start - 1) && g++ < n) start--; }
  const lampAt = start + Math.round((at - start) / step) * step;
  // (a tunnel of the prison moon with side aisles is as wide as they reach)
  const [l, r] = aislesAt(o) ?? [false, false], off = hallOf(o)?.mid ?? (Number(r) - Number(l)) * AISLE / 2; return { x: o.x + o.rx * off, y: o.y + o.ramp, z: o.z + o.rz * off, tx: o.tx, tz: o.tz, half: hallOf(o)?.half ?? o.hw + (o.caveW ?? 0) + SHOULDER + (Number(l) + Number(r)) * AISLE / 2, height: o.roof > 0 ? o.roof : hallOf(o)?.high ?? o.hw + 3 + TUBE_LIFT, back: (a - at) * spacing, front: (b - at) * spacing, mouthBack, mouthFront, bendBack, bendFront, slopeBack, slopeFront, lamp: (lampAt - at) * spacing, every: step * spacing, kind: o.zeroG ? 5 : hallOf(o) ? 6 : o.tun ?? 1 };
}

/** One value for all materials, renewed with every picture. A plain `uniform` belongs to the object that uses it, and three renews those only
 *  when the material itself has nodes: a polished part of a pod without any kept the room it was first drawn in (2026-12-25, spiegel.mjs). */
const shared = <T>(v: T): { value: T } & N => uniform(v as N).setGroup(renderGroup);

export class TunnelRoom {
  /** for `scene.environmentNode` */ readonly node: N;
  private readonly at = shared(new THREE.Vector3()); private readonly along = shared(new THREE.Vector2(0, 1)); private readonly size = shared(new THREE.Vector4(10, 12, -1, 1));
  private readonly bend = shared(new THREE.Vector4()); private readonly ends = shared(new THREE.Vector2(1, 1)); private readonly lampAt = shared(new THREE.Vector2(0, 24));
  private readonly wall = shared(new THREE.Color()); private readonly floor = shared(new THREE.Color()); private readonly lamp = shared(new THREE.Color()); private readonly glow = shared(new THREE.Color());
  /** Between the walls of a canyon half of the sky is rock: how much of it (0 … 1) and what light comes back from there. Without it the shade
   *  down there had the blue of the open sky, on sand as pale as this it looked like ice. */
  readonly gorge = shared(0); readonly gorgeLight = shared(new THREE.Color());
  /** 0 = no tunnel near this view */ readonly amount = shared(0); private readonly gain = shared(1);

  constructor(sky: THREE.Texture, private readonly look: RoomLook) {
    const { at, along, size, bend, ends, lampAt, amount, gain } = this, picture = pmremTexture(sky) as N;
    this.wall.value.copy(look.wall); this.floor.value.copy(look.floor);
    this.node = Fn((_p: N, builder: N) => {
      const out = vec3(picture).toVar();
      If(this.gorge.greaterThan(0.002), () => {
        // a mirror sees rock up to some 40 degrees above the horizon; what is rough gathers light from everywhere and gets its share
        const to = vec3(builder.context.getUV(null, builder)).toVar(), wide = smoothstep(0.12, 0.55, float(builder.context.getTextureLevel(null))).toVar();
        const rock = mix(oneMinus(smoothstep(0.38, 0.72, to.y)), oneMinus(clamp(to.y, 0, 1).mul(0.42)).mul(0.86), wide).mul(this.gorge);
        out.assign(mix(out, this.gorgeLight.mul(select(to.y.greaterThan(-0.1), float(1), float(0.8))), rock));
      });
      If(amount.greaterThan(0.002), () => {
        const rel = positionWorld.sub(at).toVar(), z = dot(rel.xz, along).toVar(), right = vec2(along.y.negate(), along.x).toVar(), ahead = z.greaterThan(0).toVar();
        const k = select(ahead, bend.y, bend.x).toVar(), slope = select(ahead, bend.w, bend.z).toVar();
        const x = dot(rel.xz, right).sub(k.mul(z).mul(z).mul(0.5)).toVar(), y = rel.y.sub(slope.mul(z)).toVar();
        const inside = oneMinus(smoothstep(size.x, size.x.add(2.5), abs(x))).mul(smoothstep(-3.5, -1.5, y)).mul(oneMinus(smoothstep(size.y, size.y.add(2.5), y)))
          .mul(smoothstep(size.z.sub(3), size.z.add(5), z)).mul(oneMinus(smoothstep(size.w.sub(5), size.w.add(3), z))).mul(amount).toVar();
        If(inside.greaterThan(0.002), () => {
          const dir = vec3(builder.context.getUV(null, builder)).toVar(), rough = float(builder.context.getTextureLevel(null)).toVar(), soft = rough.mul(rough).toVar();
          // the ray in the coordinates of the tube, from a point pulled just inside it
          const dz = dot(dir.xz, along).toVar(), d = vec3(dot(dir.xz, right).sub(k.mul(z).mul(dz)), dir.y.sub(slope.mul(dz)), dz).toVar();
          const p = vec3(clamp(x, size.x.mul(-0.97), size.x.mul(0.97)), clamp(y, 0.05, size.y.sub(0.1)), clamp(z, size.z.add(0.1), size.w.sub(0.1))).toVar(), inv = vec3(1).div(max(abs(d), vec3(1e-4))).toVar();
          const tx = size.x.sub(p.x.mul(sign(d.x))).mul(inv.x).toVar(), ty = select(d.y.greaterThan(0), size.y.sub(p.y), p.y).mul(inv.y).toVar(), tz = select(d.z.greaterThan(0), size.w.sub(p.z), p.z.sub(size.z)).mul(inv.z).toVar();
          // where the tube bends away, the wall closes the view sooner than the mouth
          const tb = sqrt(size.x.mul(1.6).div(max(abs(k), 1e-5))).mul(inv.z), side = min(tx, tb).toVar(), t = min(min(side, ty), tz).toVar(), hit = p.add(d.mul(t)).toVar();
          const down = d.y.lessThan(0), onFloor = select(down, smoothstep(0, soft.mul(2).add(0.15), side.sub(ty).div(max(ty, 0.5))), float(0)).toVar();
          // the lamps: the next one lights the place the ray meets, the others together lift the room a little
          const lampAway = abs(fract(hit.z.sub(lampAt.x).div(lampAt.y).add(0.5)).sub(0.5)).mul(lampAt.y).toVar(), high = size.y.sub(0.6).sub(hit.y);
          const light = this.lamp.mul(float(20).div(hit.x.mul(hit.x).add(high.mul(high)).add(lampAway.mul(lampAway)).add(14)).add(0.16)).toVar();
          const room = mix(this.wall, this.floor, onFloor).mul(light).add(this.glow).toVar();
          // (what hangs higher than the lamps sees none: the way up to them was negative there, the light divided by nothing, and ribs and rock under
          //  the crown of every tunnel showed black and white grains, 2026-12-28)
          // a lamp seen in the mirror: sharp in polished metal, a wide veil in rock, always the same amount of light
          const up = d.y.greaterThan(0.02), rise = size.y.sub(0.55).sub(p.y).toVar(), th = max(rise, 0.02).mul(inv.y).toVar(), lx = abs(p.x.add(d.x.mul(th))), lz = abs(fract(p.z.add(d.z.mul(th)).sub(lampAt.x).div(lampAt.y).add(0.5)).sub(0.5)).mul(lampAt.y), blur = soft.mul(th).mul(1.15).add(0.12).toVar();
          const seen = smoothstep(blur.negate(), blur, float(LAMP[0]).sub(lx)).mul(smoothstep(blur.negate(), blur, float(LAMP[1]).sub(lz))).mul(float(LAMP[0]).div(blur.mul(0.6).add(LAMP[0]))).mul(float(LAMP[1]).div(blur.mul(0.6).add(LAMP[1])));
          room.addAssign(this.lamp.mul(select(up.and(rise.greaterThan(0.02)).and(th.lessThan(min(side, tz).add(1))), seen, float(0))).mul(LAMP_GLOW));
          // through the mouth: the sky as it is, dimmed with the way to it (the mouth is small, a rough surface gathers it from everywhere)
          const open = select(d.z.greaterThan(0), ends.y, ends.x), mouth = open.mul(smoothstep(soft.mul(-0.9).sub(0.02), soft.mul(0.9).add(0.02), min(side, ty).sub(tz).div(max(tz, 1)))).mul(mix(float(1), exp(tz.div(-26)), soft)).toVar();
          // the darkness between two lamps never falls to nothing
          out.assign(mix(out, mix(room.mul(gain), out, clamp(mouth, 0, 1)), inside));
        });
      });
      return out;
    })();
  }

  /** Once per view and picture. `spacing` = metres between two samples, `intensity` = that of the surroundings right now (the room does not dim
   *  with the night outside). */
  update(path: (Pick<Path, 'samples'> & { closed?: boolean }) | null, idx: number, spacing: number, intensity: number) {
    const s = path ? roomAt(path, idx, spacing) : null; this.amount.value = s ? 1 : 0; if (!s) return;
    this.at.value.set(s.x, s.y, s.z); this.along.value.set(s.tx, s.tz); this.size.value.set(s.half, s.height, s.back, s.front); this.bend.value.set(s.bendBack, s.bendFront, s.slopeBack, s.slopeFront);
    this.ends.value.set(s.mouthBack, s.mouthFront); this.lampAt.value.set(s.lamp, s.every); this.lamp.value.copy(this.look.lamp[s.kind] ?? this.look.lamp[1]);
    if (s.kind === 2) this.glow.value.copy(this.look.sea); else this.glow.value.setRGB(0, 0, 0);
    this.gain.value = 1 / Math.max(0.06, intensity);
  }
}
