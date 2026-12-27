// ===== Brooks in the valleys (plan step 2E, point 4) =====
// The erosion (terrainErosion.ts) knows for every place how much rain runs through it and which way is down. Where enough of it meets, the
// ground turns into a stream here: it follows the fall of the land, foams on steps and stones, and on a volcano it is melt instead of water.
// Drawn by the ground itself – no mesh, no texture of its own, nothing the race knows of. The map ends at the road, and so do the brooks.
import type * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { meltLight } from './lavaCrust';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, color, float, fract, length, max, mix, oneMinus, smoothstep, texture, time, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

interface Look { /** of the water itself, and of what foams on it */ body: string; foam: string; /** metres a second on level ground */ speed: number; /** how much water a valley needs to carry a stream (0 … 1 of the map) */ from: number; lava?: boolean }
/** Worlds with something that runs. The dry ones keep their dry river beds. */
export const STREAMS: Record<string, Look> = {
  jungle: { body: '#23341f', foam: '#d3dccb', speed: 1.3, from: 0.36 },
  aquilaris: { body: '#1a5a5c', foam: '#eaf6f4', speed: 1.6, from: 0.4 },
  ice: { body: '#2f6f86', foam: '#eef6fa', speed: 1.1, from: 0.44 },
  malastare: { body: '#363f16', foam: '#cfdb9a', speed: 1.4, from: 0.42 },
  lava: { body: '#0f0a08', foam: '#ff9a3a', speed: 0.45, from: 0.46, lava: true },
};

export interface BrookInput {
  look: Look; /** `landMap` read at this place, already bent a little: slope x, slope z, water */ map: N; /** steepest slope the map can hold */ slopeMax: number;
  /** place on the ground (m) */ at: N; noise: THREE.Texture; /** a fine relief, tiles */ relief: THREE.Texture; /** height of the ground's texture 0 … 1: stones stand out of the water */ stone: N; dist: N;
}
/** What the ground becomes where water runs: `share` 0 … 1, and the rest only counts there. */
export function brook({ look, map, slopeMax, at, noise, relief, stone, dist }: BrookInput): { share: N; colour: N; tilt: N; rough: N; glow: N | null } {
  const slope = map.xy.sub(128 / 255).mul(255 / 127 * slopeMax).toVar(), steep = length(slope).toVar(), down = slope.negate().div(max(steep, 0.004)).toVar();
  const deep = map.z.add(stone.sub(0.5).mul(-0.16)).toVar(), share = smoothstep(look.from - 0.03, look.from + 0.05, deep).toVar();
  // The current: two pictures that slide a short way down the valley and take turns, so that a bend never tears the pattern apart.
  const pace = float(look.speed).mul(steep.mul(3.2).add(0.7)).toVar(), beat = time.mul(0.55), a = fract(beat), b = fract(beat.add(0.5)), turn = abs(a.sub(0.5)).mul(2).toVar();
  const slide = (phase: N, by: number): N => at.sub(down.mul(pace.mul(phase.sub(0.5).mul(1.82)))).mul(by);
  // (a broad picture and a fine one, turned against each other: one alone showed its tiles along a straight reach)
  const broad = texture(noise, vec2(at.x.mul(0.83).sub(at.y.mul(0.56)), at.x.mul(0.56).add(at.y.mul(0.83))).sub(down.mul(time.mul(look.speed * 0.21))).mul(1 / 41)).toVar();
  const wave = mix(texture(noise, slide(a, 1 / 13.7)), texture(noise, slide(b, 1 / 13.7).add(0.31)), turn).mul(0.62).add(broad.mul(0.38)).toVar(), near = oneMinus(smoothstep(60, 260, dist));
  const fine = mix(texture(relief, slide(a, 1 / 3.7)).xy, texture(relief, slide(b, 1 / 3.7).add(0.17)).xy, turn).mul(2).sub(1);
  if (look.lava) {
    // crust floats in the middle of a slow stream, the light comes out along its rims and on every step
    const heat = clamp(smoothstep(0.42, 0.7, wave.g.mul(0.6).add(broad.r.mul(0.42)).add(wave.b.mul(0.14))).mul(0.72).add(steep.mul(1.0)).add(0.07), 0, 1).mul(smoothstep(look.from - 0.02, look.from + 0.12, deep));
    return { share, colour: mix(color(look.body), vec3(0.24, 0.05, 0.012), heat), tilt: fine.mul(0.5).mul(near), rough: float(0.62), glow: meltLight(heat).mul(share) };
  }
  const step = smoothstep(0.16, 0.5, steep).mul(0.75), rock = smoothstep(0.66, 0.9, stone).mul(0.5);
  const foam = clamp(smoothstep(0.6, 0.84, wave.b.mul(0.55).add(wave.g.mul(0.35)).add(step).add(rock)), 0, 1).mul(0.86).toVar();
  const body = color(look.body).mul(wave.r.mul(0.5).add(0.72)).mul(smoothstep(look.from, look.from + 0.3, deep).mul(-0.34).add(1.08));
  return { share: share.mul(0.96), colour: mix(body, color(look.foam).mul(wave.g.mul(0.25).add(0.72)), foam), tilt: fine.mul(near).mul(steep.mul(0.9).add(0.16)).add(vec2(wave.r, wave.b).sub(0.5).mul(0.1)).mul(oneMinus(foam.mul(0.5))), rough: mix(mix(float(0.24), float(0.07), near), float(0.62), foam), glow: null };
}
