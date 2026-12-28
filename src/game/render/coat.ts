// ===== What the weather leaves on a racer (plan step 1L, points 1, 3 and 4) =====
// Dust and ash settle on what faces up and in the hollows between the panels, frost grows from the edges, rain runs back along the hull as
// a film with rivulets. One coat for the whole field: every pod of a race stands in the same weather. Looks only, no pod gets heavier.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import { raceDustRgb } from '../podDust';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { clamp, float, max, mix, normalWorldGeometry, normalize, oneMinus, positionLocal, smoothstep, texture, time, uniform, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type Num = { value: number };

/** 0 … 1 each. The game lets them grow and fade (`Coat`), the classic chain leaves them at 0. */
export const COAT: { dust: Num; colour: { value: THREE.Color }; frost: Num; wet: Num } = { dust: uniform(0), colour: uniform(new THREE.Color(0.5, 0.4, 0.3)), frost: uniform(0), wet: uniform(0) };

/** Paint with the weather on it. `hollow` 0 … 1 = seams and recesses, `noise` 0 … 1 breaks the edge of the coat. */
export function coated({ colour, rough, metal, hollow, noise }: { colour: N; rough: N; metal: N; hollow: N; noise: N }): { colour: N; rough: N; metal: N } {
  const D = COAT.dust as unknown as N, F = COAT.frost as unknown as N, W = COAT.wet as unknown as N, up = normalize(normalWorldGeometry).y;
  // rivulets: thin along the hull, slowly pushed back by the wind of the ride. One read of the coarse noise serves all three.
  const run = texture(macroTexture(), vec2(positionLocal.x.add(positionLocal.y.mul(0.8)).mul(0.62), positionLocal.z.mul(0.075).add(time.mul(0.11))));
  // (the team colour stays readable at any strength: the coat lies in patches and lets the paint through)
  const lies = up.mul(0.42).add(hollow.mul(0.62)).add(noise.sub(0.5).mul(0.7)).add(run.r.sub(0.5).mul(1.15));
  const dust = smoothstep(float(1.02).sub(D.mul(0.72)), float(1.32).sub(D.mul(0.62)), lies.add(0.35)).mul(smoothstep(0, 0.12, D)).mul(0.66);
  const grown = clamp(up.mul(0.2).add(hollow.mul(0.34)).add(run.b.mul(0.7)).add(noise.mul(0.3)), 0, 1.4), frost = smoothstep(float(1.28).sub(F.mul(0.66)), float(1.62).sub(F.mul(0.6)), grown.add(0.3)).mul(smoothstep(0, 0.1, F)).mul(0.7);
  const trail = smoothstep(0.52, 0.7, run.g).mul(W), film = W.mul(oneMinus(max(dust, frost)));
  let c: N = colour.mul(oneMinus(film.mul(0.14)));
  c = mix(c, COAT.colour, dust); c = mix(c, vec3(0.72, 0.8, 0.88), frost);
  const r = mix(mix(mix(rough, float(0.11), film.mul(0.55).add(trail.mul(0.4)).min(0.9)), float(0.93), dust), float(0.5), frost);
  return { colour: c, rough: r, metal: metal.mul(oneMinus(max(dust, frost))) };
}

/** 3B-4: the ground colour of the world of this race = the colour of the dust the pods carry (`podDust.ts`). `Game` sets it once per world; `#8a7d68` is what the race dust looked like before 3B-4, so a world that says nothing changes nothing. */
export const WORLD_DUST = new THREE.Color('#8a7d68');
export function setWorldDust(hex: string) { WORLD_DUST.set(hex); }
/** 3B-4: the colour of the Rennstaub on a pod now: the world's, towards the storm's while a dust storm lies over the field. Written into `out`. */
export function raceDust(out: THREE.Color): THREE.Color { raceDustRgb(WORLD_DUST, COAT.colour.value, COAT.dust.value, out); return out; }

/** How much lies on the pods now. Dust and frost need about half a minute to settle, a wet hull dries in ten seconds. */
export class Coat {
  private set = false;
  step(dt: number, w: { gust: string; gustAmt: number; gustColor: string; rain: number; cover: number }) {
    const to = { dust: w.gust === 'dust' ? Math.min(1, w.gustAmt * 1.05) : 0, frost: w.gust === 'snow' ? Math.min(1, w.gustAmt * 1.1) : 0, wet: Math.min(1, w.rain * 1.4) * (1 - w.cover) };
    if (w.gust === 'dust') COAT.colour.value.set(w.gustColor);
    // (the field has been standing in this weather on the grid: a race begins with most of it on the hull)
    if (!this.set) { this.set = true; COAT.dust.value = to.dust * 0.7; COAT.frost.value = to.frost * 0.7; COAT.wet.value = to.wet; return; }
    const go = (u: Num, v: number, up: number, down: number) => { u.value += (v - u.value) * (1 - Math.exp(-dt / (v > u.value ? up : down))); };
    go(COAT.dust, to.dust, 32, to.wet > 0.2 ? 6 : 60); go(COAT.frost, to.frost, 34, 26); go(COAT.wet, to.wet, 2.5, 9);
  }
  static clear() { COAT.dust.value = COAT.frost.value = COAT.wet.value = 0; }
}
