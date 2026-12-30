// ===== What only the two hot worlds have (plan step 2K) =====
// `desert` and `mesa` circle a pair of stars. The companion stands 9° beside the main sun with a third of its power and a redder light, so
// everything near the pod throws a second, paler shadow. At noon the ground far ahead mirrors the sky, and columns of dust wander over the
// open land. One small state here feeds all of it: light, shadow box (cascades.ts), disc in the sky (sky.ts), haze (atmosphere.ts), dust
// (dustDevils.ts). Game.ts calls `set` once per change of the weather or the hour.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { cameraPosition, clamp, dot, exp, float, fwidth, length, max, min, mix, oneMinus, positionWorld, sin, smoothstep, time, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** themes with two suns */
export const isHot = (theme: string) => theme === 'desert' || theme === 'mesa';
/** angle between the suns (radians), power of the companion against the main sun, its colour as a multiplier of the main light */
export const APART = 9 * Math.PI / 180, SHARE = 0.35, TINT = [1, 0.66, 0.42] as const;
/** the main sun gives this much away, so that a day with two suns is not a third brighter than before */
const KEEP = 0.88;

const UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), rise = new THREE.Vector3();
/** Where the companion stands for a sun at `d`: always exactly `APART` away, to the right and a little lower. */
export function companion(d: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  side.crossVectors(UP, d); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); rise.crossVectors(d, side).normalize();
  const c = Math.cos(APART), s = Math.sin(APART); return out.copy(d).multiplyScalar(c).addScaledVector(side, 0.94 * s).addScaledVector(rise, -Math.sqrt(1 - 0.94 * 0.94) * s).normalize();
}

/** read by the shaders of the hot worlds, all zero elsewhere */
export const HOT = {
  dir: uniform(new THREE.Vector3(0, 1, 0)) as { value: THREE.Vector3 } & N, /** colour of the disc in the sky, black = not up */ disc: uniform(new THREE.Color(0, 0, 0)) as { value: THREE.Color } & N,
  /** 0 … 1: how strongly level ground far ahead mirrors the sky */ mirage: uniform(0) as { value: number } & N,
  /** light on a grain of dust in the air, and how many of them the columns carry */ dust: uniform(new THREE.Color(0, 0, 0)) as { value: THREE.Color } & N, columns: uniform(0) as { value: number } & N,
};
const ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface HotSky { /** direction of the main sun or moon */ dir: THREE.Vector3; colour: THREE.Color; power: number; /** 0 day … 1 night */ dark: number; /** 0 … 1 sand in the air */ storm: number; sky: THREE.Color }
export class HotLand {
  readonly light = new THREE.DirectionalLight(0xffffff, 0); readonly dir = new THREE.Vector3(0, 1, 0);
  constructor(scene: THREE.Scene, shadows: boolean) { this.light.name = 'Nebensonne'; this.light.castShadow = shadows; scene.add(this.light, this.light.target); }
  /** what is left of the main sun */
  set(s: HotSky): number {
    companion(s.dir, this.dir); const day = 1 - ramp(0.25, 0.7, s.dark), clear = 1 - 0.85 * Math.min(1, s.storm), up = ramp(Math.sin(-0.6 * Math.PI / 180), Math.sin(3 * Math.PI / 180), this.dir.y), k = day * up;
    this.light.intensity = s.power * SHARE * k * clear; this.light.color.setRGB(s.colour.r * TINT[0], s.colour.g * TINT[1], s.colour.b * TINT[2]);
    HOT.dir.value.copy(this.dir); HOT.disc.value.copy(this.light.color).multiplyScalar(k * clear * clear);
    HOT.mirage.value = day * clear * ramp(Math.sin(8 * Math.PI / 180), Math.sin(17 * Math.PI / 180), s.dir.y);
    HOT.columns.value = day * clear * (0.45 + 0.55 * ramp(Math.sin(4 * Math.PI / 180), Math.sin(20 * Math.PI / 180), s.dir.y));
    HOT.dust.value.copy(s.colour).multiplyScalar(s.power * 0.25).add(s.sky.clone().multiplyScalar(0.34)).multiplyScalar(day * 0.96 + 0.04);
    return 1 - (1 - KEEP) * k * clear;
  }
  /** the light follows the pod, as the main sun does */
  place(at: THREE.Vector3) { this.light.target.position.copy(at); this.light.position.copy(at).addScaledVector(this.dir, 360); }
  dispose() { HOT.disc.value.setRGB(0, 0, 0); HOT.mirage.value = HOT.columns.value = 0; this.light.target.removeFromParent(); this.light.removeFromParent(); this.light.dispose(); }
}

/** The companion in the sky: a small sharp disc with a warm veil round it. Distances on the unit sphere, not cosines: near 1 those run out of digits. */
export function companionDisc(d: N): N {
  const off = length(d.sub(HOT.dir)), disc = oneMinus(smoothstep(0.0118, 0.0142, off)), veil = exp(off.mul(-36)).mul(5.2).add(exp(off.mul(-9)).mul(0.34));
  return HOT.disc.mul(veil).add(HOT.disc.mul(vec3(1, 1.18, 1.5)).mul(disc.mul(38))); // (the disc itself is hotter than its veil)
}

/** Inferior mirage: seen at less than a degree, hot level ground bends the view up into the sky. `lake` = how much of the picture is sky.
 *  The edge swims with the rising air. `sky` = colour of the air above the horizon in that direction. */
export function mirage(sky: N, patches: N): { lake: N; colour: N } {
  const to = positionWorld.sub(cameraPosition), dist = max(length(to), 1), graze = to.y.negate().div(dist), rd = to.div(dist);
  const across = rd.x.mul(173).add(rd.z.mul(131)), swim = sin(across.add(time.mul(2.3))).mul(sin(across.mul(0.37).sub(time.mul(1.1)))).mul(0.007);
  // level = its height hardly changes from pixel to pixel; the normal of a mesh is not there for everything that takes the haze
  const level = oneMinus(smoothstep(0.02, 0.075, fwidth(positionWorld.y).div(max(length(fwidth(positionWorld.xz)), 1e-3))));
  // (from 5 m up that begins some 110 m ahead; real air would need twice the way, but nobody could see it from a pod)
  const lake = oneMinus(smoothstep(0.02, 0.047, graze.add(swim))).mul(smoothstep(0, 0.002, graze)).mul(level).mul(smoothstep(90, 230, dist)).mul(smoothstep(0.34, 0.5, patches)).mul(HOT.mirage);
  return { lake: clamp(lake, 0, 1).mul(0.9), colour: min(vec3(sky).mul(mix(float(1.02), float(1.2), smoothstep(0.004, 0.03, graze))), vec3(6)) };
}
void dot;
