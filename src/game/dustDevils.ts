// ===== Columns of dust over the hot land (plan step 2K) =====
// By day a few whirlwinds wander over the open ground of `desert` and `mesa`, well away from every road: looks only, no pod feels them.
// Each is a sleeve that widens upwards, drawn twice (a dense core, a torn outer skin) with a skirt of sand round its foot. The noise climbs
// and turns in the shader, the CPU moves four objects per frame.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from './textures';
import { mulberry32 } from './trackBuilder';
import { HOT } from './render/hotLand';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, cos, dot, float, mix, normalView, oneMinus, positionGeometry, positionViewDirection, pow, sin, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** nearest they come to the edge of a road, how far they stray from their home, how many there are */
export const DEVIL_KEEP = 55, DEVIL_ROAM = 26, DEVILS = 5;
export interface DevilHome { x: number; z: number; /** metres high */ tall: number; phase: number; /** seconds for one round */ round: number }
interface Land { edgeDist(x: number, z: number): number; heightAt(x: number, z: number): number }

/** Level places beside the course, `DEVIL_KEEP` + `DEVIL_ROAM` from every road, spread along it so that some are always in sight. */
export function devilHomes(path: { x: number; z: number; rx: number; rz: number; hw: number }[], land: Land, seed: number, taken: { x: number; z: number; r: number }[] = []): DevilHome[] {
  const rnd = mulberry32(seed), out: DevilHome[] = [], n = path.length;
  for (let k = 0; k < DEVILS; k++) for (let tries = 0; tries < 60; tries++) {
    const s = path[Math.floor((k + rnd()) / DEVILS * n) % n], off = (s.hw + DEVIL_KEEP + DEVIL_ROAM + 12 + rnd() * 170) * (rnd() < 0.5 ? -1 : 1), x = s.x + s.rx * off, z = s.z + s.rz * off;
    if (land.edgeDist(x, z) < DEVIL_KEEP + DEVIL_ROAM + 4) continue;
    const y = land.heightAt(x, z); let steep = 0; for (const [a, b] of [[18, 0], [-18, 0], [0, 18], [0, -18]]) steep = Math.max(steep, Math.abs(land.heightAt(x + a, z + b) - y)); if (steep > 5) continue;
    if (taken.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + DEVIL_ROAM * 0.6) ** 2) || out.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < 180 ** 2)) continue;
    out.push({ x, z, tall: 26 + rnd() * 30, phase: rnd() * 100, round: 70 + rnd() * 60 }); break;
  }
  return out;
}
/** Where a column stands at time `t`: a lazy figure of two periods that never leaves the circle of `DEVIL_ROAM`. */
export function devilAt(h: DevilHome, t: number): [x: number, z: number] {
  const a = (t / h.round + h.phase) * Math.PI * 2; return [h.x + DEVIL_ROAM * (0.49 * Math.sin(a) + 0.21 * Math.sin(a * 2.37 + 1)), h.z + DEVIL_ROAM * (0.49 * Math.cos(a * 0.83) + 0.21 * Math.cos(a * 1.71 + 2))]; // (0.7 along each axis at most: 0.99 across)
}

/** a sleeve of height 1: `foot` and `top` radius, `bow` > 1 keeps it narrow for longer */
function sleeve(around: number, up: number, foot: number, top: number, bow: number) {
  const g = new THREE.CylinderGeometry(1, 1, 1, around, up, true); g.translate(0, 0.5, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i), r = foot + (top - foot) * h ** bow; p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); }
  return g;
}
/** `turn` = rounds of the pattern per second, `torn` 0 … 1 = how ragged it is */
/** airborne dust is the pale, fine part of the sand under it */
const fine = (sand: THREE.Color) => { const l = 0.2126 * sand.r + 0.7152 * sand.g + 0.0722 * sand.b, k = 1.25; return new THREE.Color((l + (sand.r - l) * 0.42) * k, (l + (sand.g - l) * 0.42) * k, (l + (sand.b - l) * 0.42) * k); };
function whirl(sand: THREE.Color, turn: number, torn: number, strength: number, low: boolean) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.name = 'Staubteufel';
  const seed = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.seed ?? 0), h = uv().y, a = uv().x, T = time.add(seed);
  if (!low) { // the column leans and writhes, more the higher it is
    const y = positionGeometry.y, w = vec2(sin(T.mul(0.71).add(y.mul(2.7))), cos(T.mul(0.57).add(y.mul(2.1)))).mul(y).mul(0.075);
    m.positionNode = vec3(positionGeometry.x.add(w.x), y, positionGeometry.z.add(w.y));
  }
  // (whole numbers of tiles round the sleeve: no seam)
  const big = texture(macroTexture(), vec2(a.mul(2).add(h.mul(1.6)).sub(T.mul(turn)), h.mul(low ? 0.5 : 1.1).sub(T.mul(0.19)))), thin = texture(macroTexture(), vec2(a.mul(5).sub(h.mul(2.4)).sub(T.mul(turn * 1.7)), h.mul(low ? 0.9 : 2.6).sub(T.mul(0.43))));
  const cloud = big.r.mul(0.62).add(thin.g.mul(0.5)), body = smoothstep(0.2 + 0.24 * torn, 0.66, cloud);
  const rim = pow(abs(dot(normalView, positionViewDirection)), 1.5), ends = low ? pow(oneMinus(h), 1.6) : smoothstep(0, 0.05, h).mul(oneMinus(smoothstep(0.5, 1, h.add(big.g.sub(0.5).mul(0.35)))));
  // two shades: what turns towards the light and what is in the shadow of the column
  const shade = mix(float(0.7), float(1.12), smoothstep(0.35, 0.75, big.b));
  m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust).mul(shade), clamp(body.mul(rim).mul(ends).mul(strength).mul(HOT.columns), 0, 0.85));
  return m;
}

export class DustDevils {
  readonly group = new THREE.Group(); private readonly rows: { home: DevilHome; g: THREE.Group }[]; private readonly gone: { dispose(): void }[] = [];
  constructor(homes: DevilHome[], sand: THREE.Color, private readonly ground: (x: number, z: number) => number) {
    this.group.name = 'Staubteufel';
    const core = sleeve(24, 18, 0.03, 0.13, 1.35), skin = sleeve(32, 20, 0.062, 0.25, 1.1), skirt = sleeve(32, 4, 0.11, 0.42, 0.65), dust = fine(sand), mats = [whirl(dust, 0.62, 0, 1, false), whirl(dust, 0.34, 0.45, 0.8, false), whirl(dust, 0.24, 0.1, 1, true)];
    this.gone.push(core, skin, skirt, ...mats);
    this.rows = homes.map(home => {
      const g = new THREE.Group(); [core, skin, skirt].forEach((geo, i) => {
        const o = new THREE.Mesh(geo, mats[i]); o.scale.set(home.tall, i === 2 ? home.tall * 0.12 : home.tall, home.tall); o.userData.seed = home.phase * 7 + i * 31; o.castShadow = o.receiveShadow = false; o.renderOrder = 3 + i;
        // (it leans out of the box of its geometry)
        geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.8); g.add(o);
      }); this.group.add(g); return { home, g };
    });
  }
  update(t: number) {
    const on = HOT.columns.value > 0.02; this.group.visible = on; if (!on) return;
    for (const { home, g } of this.rows) { const [x, z] = devilAt(home, t); g.position.set(x, this.ground(x, z) - 0.15, z); }
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
