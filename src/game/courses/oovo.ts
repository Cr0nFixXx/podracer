// ===== What stands along the two courses of the prison moon (steps 2Q, 2QA, 2QB, 2026-12-29) =====
// Both ran over empty plates with the same hoops, masts and boxes of cells beside them. All shapes are our own now, modelled in Blender (tools/blender/oovo.py), and no part
// stands on both courses.
// Oovo-IV-Gefängnis, block 07, in use: every cell is a six-sided capsule that can be drawn out and flown away. Towers and long blocks are made of them, locks span the road,
// carriers bring ore from the rims of the craters.
// Henker-Sprint, the pit: block 12 has burst and the open cast stands still. Who was left behind lives in capsules under gold foil, between benches of dark rock, trucks that
// tipped over and an excavator that will never move again.
// The way of finding places is the one of the ocean world (`PLANS` in aquilaris.ts). Looks only, the physics knows none of it.
import * as THREE from 'three/webgpu';
import { buildWards, openWard, wardPools, wardSpots } from '../cellWard';
import { insideDetention } from '../detention';
import { buildHalls, hallPools, insideHall } from '../stationHalls';
import type { TrackData } from '../trackBuilder';
import { FAR, Gezeitenkueste, LIFT, onTide, PLANS, REACH, type Plan } from './aquilaris';
import { onIlum } from './ilum';
import { onMalastare } from './malastare';
import { onMustafar } from './mustafar';
import { poolSkin } from '../render/plumes';
import { surfaceCore } from '../render/surface';
import { pools } from './pipeworks';
import { h2, v3, type Input } from './shared';

export const onMoon = (td: TrackData) => td.def?.id === 'oovo' || td.def?.id === 'executioner', onPit = (td: TrackData) => td.def?.id === 'executioner';
/** courses whose gates, signs, edges and lamps are all their own: nothing of the common decor stands there */
export const dressed = (td: TrackData) => onTide(td) || onMoon(td) || onIlum(td) || onMalastare(td) || onMustafar(td);

type Extra = Plan['extra'][number];
/** `n` places of one part, evenly along the course and shaken a little */
const row = (part: string, n: number, out: number, spread: number, small: number, big: number, r: number, seed: number): Extra[] => Array.from({ length: n }, (_, i) => [part, 0.012 + 0.976 * (i + 0.15 + 0.7 * h2(i, seed)) / n, h2(i, seed + 1) > 0.5 ? 1 : -1, out + spread * h2(i, seed + 2), small + (big - small) * h2(i, seed + 3), r] as const);
const towers = (n: number, out: number, small: number, big: number, seed: number): Plan['towers'] => Array.from({ length: n }, (_, i) => [0.02 + 0.96 * (i + 0.2 + 0.6 * h2(i, seed)) / n, (i + (h2(i, seed + 1) > 0.7 ? 1 : 0)) % 2 ? 1 : -1, out + 8 * h2(i, seed + 2), small + (big - small) * h2(i, seed + 3)] as const);

Object.assign(PLANS, {
  oovo: {
    name: 'Block 07', rib: 'druckspant', snug: true, keep: (td: TrackData, i: number) => insideDetention(td, i) || insideHall(td, i), avoid: wardSpots, /* (2QH: the blocks keep their own ground free, behind them the moon goes on) */ swept: insideHall, fringe: [['splitterfels', 0.62, 0.5, 1.5, 3.3], ['findling', 1, 0.2, 0.6, 7.2]],
    tower: 'wabenturm', house: ['containerstapel', 'kuehlfaecher', 'containerstapel', 'erzlaster'], gate: 'schleusentor', lamp: 'bahnleuchte', towers: towers(24, 27, 0.9, 1.45, 211), gates: [0.026, 0.13, 0.2, 0.236, 0.3, 0.392, 0.532, 0.63, 0.7, 0.765, 0.86, 0.925],
    // (2QD: two places that tell a story, three times each round the course, chosen with tools/ci/eben.ts where one sees them from the road; the last number keeps walls and towers away)
    extra: [['bruchkapsel', 0.2726, 1, 21, 1.2, 25], ['wachraupe', 0.3021, -1, 19, 1.15, 25], ['bruchkapsel', 0.9315, 1, 21, 1.2, 25], ['wachraupe', 0.57, 1, 19, 1.2, 25], ['bruchkapsel', 0.9962, -1, 21, 1.2, 25], ['wachraupe', 0.8001, -1, 19, 1.15, 25], ...row('zellenriegel', 22, 27, 7, 0.82, 1, 24, 221), ...row('dockarm', 16, 19, 12, 0.9, 1.2, 14, 231), ...row('foerderkran', 11, 18, 22, 0.95, 1.3, 13, 241)],
    walls: ['kraterwand', 200, 4, 18, 0.6, 1.45, 41], loose: [['zackenberg', 70, 38, 250, 0.6, 2.1, 17], ['findling', 96, 8, 80, 0.5, 1.7, 7.2], ['erzlaster', 14, 10, 30, 0.95, 1.15, 8], ['containerstapel', 26, 8, 24, 0.85, 1.15, 6.2]],
  },
  executioner: {
    name: 'Die Grube', rib: 'grubenstempel', snug: true, keep: insideDetention, fringe: [['schlacke', 0.5, 0.6, 1.5, 3.6], ['kluftblock', 1, 0.22, 0.65, 7.2]],
    tower: 'wrackblock', house: ['folienhaus', 'spiegelblume', 'kapselrest', 'folienhaus', 'lorenzug'], gate: 'krantor', lamp: 'notlampe', towers: towers(26, 21, 0.9, 1.45, 311), gates: [0.03, 0.175, 0.245, 0.33, 0.42, 0.57, 0.605, 0.69, 0.745, 0.86, 0.955],
    // (2QD: two places that tell a story, three times each round the course, chosen with tools/ci/eben.ts where one sees them from the road; the last number keeps walls and towers away)
    extra: [['bohrkrone', 0.2338, 1, 19, 1.15, 25], ['algenwand', 0.2067, -1, 15.5, 1.1, 25], ['bohrkrone', 0.6915, 1, 19, 1.2, 25], ['algenwand', 0.405, 1, 15.5, 1.2, 25], ['bohrkrone', 0.8586, -1, 19, 1.15, 25], ['algenwand', 0.8982, 1, 15.5, 1.15, 25], ...row('schaufelrad', 8, 44, 12, 0.85, 1.1, 33, 321), ...row('rumpfspant', 16, 22, 8, 0.85, 1.2, 19, 331)],
    walls: ['strossenwand', 260, 4, 14, 0.75, 1.95, 41], loose: [['grubenzahn', 60, 16, 120, 0.7, 2.2, 12], ['kluftblock', 70, 8, 70, 0.5, 1.9, 7.2], ['kapselrest', 40, 6, 30, 0.85, 1.25, 5.2], ['folienhaus', 26, 13, 34, 0.9, 1.25, 10], ['lorenzug', 18, 14, 30, 0.9, 1.15, 12], ['spiegelblume', 24, 9, 40, 0.8, 1.3, 7]],
  },
} satisfies Record<string, Plan>);
Object.assign(REACH, { zellenriegel: 19, kluftblock: 7.4, findling: 7.4, foerderkran: 12, dockarm: 13, rumpfspant: 17, schaufelrad: 33, lorenzug: 11.4 });
Object.assign(LIFT, { wabenturm: 10, zellenriegel: 9, kraterwand: 11, strossenwand: 11, zackenberg: 8, dockarm: 9, foerderkran: 8, containerstapel: 3.6, kuehlfaecher: 7, schaufelrad: 5, wrackblock: 5, rumpfspant: 4, folienhaus: 3.6, grubenzahn: 6, spiegelblume: 5, lorenzug: 1.8, kapselrest: 1.2, findling: 2, kluftblock: 2, bruchkapsel: 2.6, wachraupe: 2.6, bohrkrone: 2.8, algenwand: 2 });
Object.assign(FAR, { zackenberg: 3600, grubenzahn: 2800, schaufelrad: 3600, zellenriegel: 2600, foerderkran: 2200, dockarm: 2000, wrackblock: 2600, kuehlfaecher: 1500, bruchkapsel: 2200, wachraupe: 2200, bohrkrone: 2600, algenwand: 2200 });

export class Mondgrund extends Gezeitenkueste {
  constructor(o: Input) { super(o); this.shafts(PLANS[o.td.def.id].rib); if (o.td.def.halls) this.station(); if (onPit(o.td) && surfaceCore()) this.lampLight(); this.update(0); }
  private cranes?: ReturnType<typeof buildHalls>; private lights?: ReturnType<typeof buildWards>;
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); this.cranes?.(t, eye); this.lights?.(t, eye); }
  /** 2QF: the halls of block 07 and the light of their lamps on the road */
  private station() {
    const o = { td: this.o.td, skins: this.o.skins, group: this.group, keep: <T extends { dispose(): void }>(d: T) => this.keep(d), stay: (m: THREE.Object3D, x: number, z: number, far: number) => { this.things.push({ m: m as THREE.Mesh, x, z, far: far * far }); } };
    this.cranes = buildHalls(o); this.lights = buildWards(o);
    const list = surfaceCore() ? [...hallPools(this.o.td), ...wardPools(this.o.td)] : []; if (!list.length) return; const skin = this.keep(poolSkin()); for (const l of list) { if (!l.length) continue; const m = new THREE.Mesh(this.keep(pools(this.o.td.main.samples, l)), skin); m.name = 'Lampenschein'; m.renderOrder = 3; m.castShadow = m.receiveShadow = false; this.group.add(m); }
  }
  /** 2QE: what the last lamps of the pit throw on the road. Without it the road was black from the mouth to the far end, and nobody could read a bend at speed. Here and there a lamp is dead. */
  private lampLight() {
    const skin = this.keep(poolSkin()); for (const path of this.o.td.paths) {
      const P = path.samples, list: { i: number; x: number; r: number; c: [number, number, number]; beat: boolean }[] = [];
      for (let i = 5, n = 0; i < P.length - 5; i += 9, n++) { const s = P[i]; if (!(s.roof > 0) || s.zeroG || s.gap || s.ramp > 0 || s.tun === 2 || h2(i, 31) < 0.14) continue; const k = 0.8 + 0.5 * h2(i, 33), sd = n % 2 ? 1 : -1; list.push({ i, x: sd * s.hw * (0.3 + 0.35 * h2(i, 32)), r: 17 + 6 * h2(i, 34), c: [0.3 * k, 0.215 * k, 0.145 * k], beat: false }); }
      if (!list.length) continue; const m = new THREE.Mesh(this.keep(pools(P, list)), skin); m.name = 'Lampenschein'; m.renderOrder = 3; m.castShadow = m.receiveShadow = false; this.group.add(m);
    }
  }
  /** The tubes without weight are open lattices (`latticeSkin`). The same arches as in the tunnels hold them, from outside. */
  private shafts(part: string) {
    const up = v3(0, 1, 0), free = openWard(this.o.td); for (const path of this.o.td.paths) { if (free && path === this.o.td.main) continue; /* (2QH: cellWard.ts) */ const P = path.samples; for (let i = 4; i < P.length - 4; i += 14) { const s = P[i]; if (!s.zeroG || !P[i - 4].zeroG || !P[i + 4].zeroG) continue; const m = this.show(part, 1); if (!m) return; m.matrixAutoUpdate = false; m.matrix.compose(v3(s.x, s.y - 1.2, s.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(s.tx, s.tz)), v3((s.hw + 4.6) / 28, (s.hw + 12.2) / 26, 1)); this.things.push({ m, x: s.x, z: s.z, far: 760 * 760 }); } }
  }
}
