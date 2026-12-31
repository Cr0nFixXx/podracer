// ===== What stands along the two courses of the ice desert (steps 2R, 2RA, 2RB, 2026-12-30) =====
// Both ran over violet plates between fences of glowing crystal. All shapes are our own now, modelled in Blender (tools/blender/ilum.py), and no part stands on both courses.
// Kristallschlucht-Sprint, the listeners: a people that lent its ear to the ice. Narrow halls cut into dark slate, towers like tuning forks, a gap for the wind in everything.
// Broken glaciers line the road. Crystal is rare: a seam, a blade that hums, a cluster every few kilometres. Today only expeditions come here, their tents are the one warm light.
// Prismen-Ring, the light works: an abandoned plant that caught the sun, bundled it and took it apart. Pale stone, mirrors, three-sided prisms, columns of quartzite, snow.
// The way of finding places is the one of the ocean world (`PLANS` in aquilaris.ts). Looks only, the physics knows none of it.
import { TUNNEL_SHOULDER, type TrackData } from '../trackBuilder';
import { FAR, Gezeitenkueste, LIFT, PLANS, REACH, type Plan } from './aquilaris';
import { beside, h2, type Input } from './shared';

export const onPrism = (td: TrackData) => td.def?.id === 'prism', onIlum = (td: TrackData) => td.def?.id === 'crystal' || onPrism(td);

type Extra = Plan['extra'][number];
/** `n` places of one part, evenly along the course and shaken a little */
const row = (part: string, n: number, out: number, spread: number, small: number, big: number, r: number, seed: number): Extra[] => Array.from({ length: n }, (_, i) => [part, 0.014 + 0.972 * (i + 0.15 + 0.7 * h2(i, seed)) / n, h2(i, seed + 1) > 0.5 ? 1 : -1, out + spread * h2(i, seed + 2), small + (big - small) * h2(i, seed + 3), r] as const);
const towers = (n: number, out: number, small: number, big: number, seed: number): Plan['towers'] => Array.from({ length: n }, (_, i) => [0.022 + 0.956 * (i + 0.2 + 0.6 * h2(i, seed)) / n, (i + (h2(i, seed + 1) > 0.7 ? 1 : 0)) % 2 ? 1 : -1, out + 8 * h2(i, seed + 2), small + (big - small) * h2(i, seed + 3)] as const);

Object.assign(PLANS, {
  crystal: {
    name: 'Die Lauscher', rib: 'lauschbogen', bare: true, snug: true, fringe: [['firnblock', 0.52, 0.4, 1.35, 3.9], ['pressruecken', 1, 0.4, 1.15, 4.6]],
    tower: 'stimmgabel', house: ['lauschhalle', 'schneekammer', 'lauschhalle', 'expedition'], gate: 'klangtor', lamp: 'wegkristall', towers: towers(20, 27, 0.9, 1.3, 411), gates: [0.047, 0.128, 0.21, 0.292, 0.41, 0.545, 0.655, 0.77, 0.87, 0.945],
    // (2RC: two places that tell a story, three times each round the course, chosen with tools/ci/eben.ts where one sees them from the road; the last number keeps walls and towers away)
    extra: [['kernlager', 0.2521, -1, 17, 1.15, 25], ['horchschale', 0.1382, 1, 18.5, 1.1, 25], ['kernlager', 0.3809, 1, 17, 1.1, 25], ['horchschale', 0.8744, 1, 18.5, 1.15, 25], ['kernlager', 0.7979, -1, 17, 1.2, 25], ['horchschale', 0.234, 1, 18.5, 1.05, 25], ...row('hallenportal', 6, 36, 10, 0.86, 1.05, 27, 421), ...row('spaltenschiff', 7, 21, 14, 0.9, 1.2, 17, 431)],
    walls: ['gletscherbruch', 270, 4, 15, 0.6, 1.6, 41], loose: [['schieferzahn', 84, 14, 170, 0.5, 1.75, 11], ['kristallmal', 15, 12, 44, 0.6, 1.15, 10], ['expedition', 14, 10, 26, 0.95, 1.1, 9.5], ['schneekammer', 20, 11, 34, 0.9, 1.25, 10]],
  },
  prism: {
    name: 'Das Lichtwerk', rib: 'lichtrippe', bare: true, snug: true, fringe: [['splitterstock', 0.4, 0.5, 1.4, 3.7], ['wehenstein', 1, 0.4, 1.3, 4.7]],
    tower: 'prismenwarte', house: ['linsenhaus', 'spiegelfaecher', 'linsenhaus'], gate: 'prismentor', lamp: 'sonnenstein', towers: towers(20, 27, 0.9, 1.3, 511), gates: [0.032, 0.115, 0.19, 0.285, 0.375, 0.49, 0.605, 0.7, 0.81, 0.925],
    // (2RC: two places that tell a story, three times each round the course, chosen with tools/ci/eben.ts where one sees them from the road; the last number keeps walls and towers away)
    extra: [['linsenschlitten', 0.0977, -1, 16.5, 1.2, 25], ['schleifbank', 0.0556, -1, 15.5, 1.15, 25], ['linsenschlitten', 0.4678, 1, 16.5, 1.15, 25], ['schleifbank', 0.4965, -1, 15.5, 1.2, 25], ['linsenschlitten', 0.8903, -1, 16.5, 1.25, 25], ['schleifbank', 0.8192, 1, 15.5, 1.15, 25], ...row('strahlgang', 14, 19, 12, 0.9, 1.2, 22, 521), ...row('gratruine', 7, 30, 16, 0.85, 1.15, 20, 541)],
    walls: ['saeulenwand', 180, 4, 16, 0.6, 1.5, 41], loose: [['quarznadel', 88, 12, 150, 0.5, 1.75, 9.6], ['heliostat', 18, 17, 60, 0.9, 1.3, 12.5], ['spiegelfaecher', 18, 13, 44, 0.85, 1.2, 14], ['linsenhaus', 18, 13, 36, 0.9, 1.2, 12]],
  },
} satisfies Record<string, Plan>);
Object.assign(REACH, { schieferzahn: 11.4, kristallmal: 10.4, expedition: 8.8, schneekammer: 10.6, quarznadel: 11, heliostat: 11, spiegelfaecher: 9, linsenhaus: 11.6 });
Object.assign(LIFT, { stimmgabel: 8, lauschhalle: 9, schneekammer: 3, gletscherbruch: 11, schieferzahn: 11, kristallmal: 4, expedition: 0.4, hallenportal: 9, spaltenschiff: 3, prismenwarte: 7, spiegelfaecher: 7, linsenhaus: 7, saeulenwand: 11, quarznadel: 9, heliostat: 7, strahlgang: 8, gratruine: 7, kernlager: 2.6, horchschale: 2.8, linsenschlitten: 2.6, schleifbank: 2.6 });
Object.assign(FAR, { hallenportal: 3200, schieferzahn: 3000, quarznadel: 2800, strahlgang: 2600, gratruine: 2400, heliostat: 2600, spaltenschiff: 1900, kristallmal: 2000, kernlager: 2200, horchschale: 2400, linsenschlitten: 2200, schleifbank: 2000 });

export class Frostreich extends Gezeitenkueste {
  constructor(o: Input) { super(o); this.caverns(onPrism(o.td)); this.update(0); }
  /** Below ground: great crystals grow out of the walls of the caves, never over the road, and ice or broken columns lie between them. */
  private caverns(light: boolean) {
    for (const path of this.o.td.paths) {
      const P = path.samples; for (let i = 24, n = 0; i < P.length - 24; i += 11, n++) {
        const s = P[i], sd = n % 2 ? 1 : -1; if (!(s.roof > 0) || s.tun !== 3 || ![-10, 0, 10].every(q => P[i + q].roof > 0 && !(sd > 0 ? P[i + q].openR : P[i + q].openL))) continue;
        const big = n % 3 === 0, part = big ? (light ? 'quarznadel' : 'kristallmal') : light ? 'splitterstock' : 'firnblock', k = part === 'kristallmal' ? 0.42 + 0.26 * h2(i, 3) : part === 'quarznadel' ? 0.3 + 0.16 * h2(i, 4) : 0.8 + 0.7 * h2(i, 5), R = ({ kristallmal: 9, quarznadel: 7.6, splitterstock: 3, firnblock: 3.4 } as Record<string, number>)[part] * k;
        const wall = Math.max(s.hw + TUNNEL_SHOULDER, (sd > 0 ? s.wallR : s.wallL) || 0), p = beside(s, sd * Math.max(wall + 0.5, s.hw + R + 0.6)), m = this.show(part, k); if (!m) return;
        m.position.set(p.x, s.y + s.ramp - sd * s.hw * s.bank + 0.1, p.z); m.rotation.y = h2(i, 6) * 6.28; if (part === 'quarznadel') m.scale.y = k * 0.66; this.stay(m, 560);
      }
    }
  }
}
