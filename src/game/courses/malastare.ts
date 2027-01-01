// ===== What stands along the two courses of the gas world (step 2MR, 2026-12-30) =====
// Both ran over bare flats between the same mushrooms of rock, hoops and masts as two other worlds. All shapes are our own now, modelled in Blender
// (tools/blender/malastare.py), and no part stands on both courses.
// Malastare-100-Sprint, the boiling works: a plant that boils salt and sulphur out of the ground and has outgrown its land. Bellied kettles in red lead and tar, flanges,
// bundles of pipes, terraces of sulphur, dark rock the rain has cut into ribs.
// Methan-Derby, the gas cutters: people who catch rising gas in skins. They live under bells of clay, their masts carry bladders in nets, mud and salt cover everything.
// The way of finding places is the one of the ocean world (`PLANS` in aquilaris.ts). The places both courses had before (pipeworks.ts, derby.ts) stay, `avoid` keeps
// everything here clear of them. What stands along the new side roads is in byways.ts (2MV). Looks only, the physics knows none of it.
import type { TrackData } from '../trackBuilder';
import { FAR, Gezeitenkueste, LIFT, PLANS, REACH, type Plan } from './aquilaris';
import { bywayPlaces, Nebenwege } from './byways';
import { derbyPlaces } from './derby';
import { pipeworksPlaces } from './pipeworks';
import { h2, type CourseSet, type Input } from './shared';

export const onWorks = (td: TrackData) => td.def?.id === 'malastare', onGas = (td: TrackData) => td.def?.id === 'methane', onMalastare = (td: TrackData) => onWorks(td) || onGas(td);

type Extra = Plan['extra'][number];
/** `n` places of one part, evenly along the course and shaken a little */
export const row = (part: string, n: number, out: number, spread: number, small: number, big: number, r: number, seed: number): Extra[] => Array.from({ length: n }, (_, i) => [part, 0.014 + 0.972 * (i + 0.15 + 0.7 * h2(i, seed)) / n, h2(i, seed + 1) > 0.5 ? 1 : -1, out + spread * h2(i, seed + 2), small + (big - small) * h2(i, seed + 3), r] as const);
export const towers = (n: number, out: number, small: number, big: number, seed: number): Plan['towers'] => Array.from({ length: n }, (_, i) => [0.022 + 0.956 * (i + 0.2 + 0.6 * h2(i, seed)) / n, (i + (h2(i, seed + 1) > 0.7 ? 1 : 0)) % 2 ? 1 : -1, out + 8 * h2(i, seed + 2), small + (big - small) * h2(i, seed + 3)] as const);
/** a course that had places of its own before gets the scenery of its plan as well */
export function planned<T extends CourseSet>(set: T, o: Input): T { const land = set.keep(new Gezeitenkueste(o)), ways = onMalastare(o.td) ? set.keep(new Nebenwege(o)) : null, own = set.update.bind(set); set.group.add(land.group); if (ways) set.group.add(ways.group); set.update = (t, eye, pods) => { own(t, eye, pods); land.update(t, eye, pods); ways?.update(t, eye, pods); }; return set; }

Object.assign(PLANS, {
  malastare: {
    name: 'Das Siedewerk', rib: 'rohrspant', bare: true, snug: true, avoid: td => [...pipeworksPlaces(td), ...bywayPlaces(td)], fringe: [['krustenbruch', 0.62, 0.5, 1.45, 3.7], ['flanschrohr', 1, 0.65, 1.2, 4.1]],
    tower: 'siedeturm', house: ['kesselhaus', 'rippentank', 'kesselhaus', 'stempelpumpe'], gate: 'siedetor', lamp: 'siedelampe', towers: towers(24, 26, 0.88, 1.22, 611), gates: [0.026, 0.12, 0.215, 0.35, 0.43, 0.56, 0.625, 0.745, 0.865, 0.965],
    // (2MT: two places that tell of an accident and of a works given up, three times each round the course, where the land lies as high as the road: further down one sees nothing of them. The tongue of slag reaches 19 m out, hence 25. The last number keeps walls and towers away, one stood in front of three of them)
    extra: [['siedepfannen', 0.306, 1, 16.5, 1.3, 25], ['schlackekipper', 0.204, -1, 25, 1.12, 25], ['siedepfannen', 0.671, -1, 16.5, 1.25, 25], ['schlackekipper', 0.4925, 1, 25, 1.15, 25], ['siedepfannen', 0.905, 1, 17, 1.2, 25], ['schlackekipper', 0.822, -1, 25, 1.1, 25], ...row('rohrbruecke', 15, 20, 12, 0.88, 1.2, 22, 621), ...row('sinterbecken', 17, 17, 14, 0.85, 1.3, 14, 631)],
    walls: ['rinnenwand', 1300, 4, 16, 0.6, 1.5, 41], loose: [['rinnenberg', 110, 24, 170, 0.6, 1.9, 17], ['rippentank', 16, 14, 44, 0.9, 1.25, 11], ['stempelpumpe', 14, 13, 40, 0.9, 1.2, 13]],
  },
  methane: {
    name: 'Die Gasstecher', rib: 'hautspant', bare: true, snug: true, avoid: td => [...derbyPlaces(td), ...bywayPlaces(td)], fringe: [['krustenplatten', 0.6, 0.5, 1.45, 3.9], ['septarie', 1, 0.4, 1.2, 4.4]],
    tower: 'blasenturm', house: ['glockenhaus', 'gasnest', 'glockenhaus'], gate: 'blasentor', lamp: 'gaslaterne', towers: towers(24, 25, 0.88, 1.25, 711), gates: [0.03, 0.115, 0.2, 0.285, 0.41, 0.5, 0.6, 0.72, 0.825, 0.92],
    // (2MX, 2027-01-01: half of the round showed nothing but flats under a grey sky. Four big places fill the middle distance, each where one looked into the void: herds of bladders
    //  that stand over the land, a hill that wells up out of the ground, a ridge of salt plates, frames with skins the light shines through. They come first and choose their ground.)
    //  The road runs on a bank here, in places thirty metres over the land, and a rim of rock five metres high lines it. What is low stands only where its foot comes up to the road
    //  (measured with tools/ci/malorte.ts, which asks `footOf`), the herds reach over forty metres and take the high banks, where there was nothing at all to see.
    extra: [['schlammdom', 0.283, 1, 46, 1.12, 30], ['schlammdom', 0.406, 1, 46, 1.2, 30], ['schlammdom', 0.645, -1, 46, 1.05, 30], ['schlammdom', 0.709, -1, 46, 1.22, 30], ['schlammdom', 0.852, 1, 46, 1.15, 30],
      ['blasenherde', 0.062, -1, 35, 1.2, 29], ['blasenherde', 0.079, 1, 35, 1.3, 29], ['blasenherde', 0.122, 1, 35, 1.25, 29], ['blasenherde', 0.176, -1, 35, 1.1, 29], ['blasenherde', 0.344, 1, 35, 1.15, 29], ['blasenherde', 0.474, 1, 35, 1.15, 29], ['blasenherde', 0.557, -1, 35, 1.35, 29],
      ['blasenherde', 0.578, 1, 35, 1.3, 29], ['blasenherde', 0.748, 1, 35, 1.15, 29], ['blasenherde', 0.809, -1, 35, 1.1, 29], ['blasenherde', 0.876, -1, 35, 1.25, 29], ['blasenherde', 0.957, 1, 35, 1.2, 29],
      ['salzrippe', 0.02, 1, 17, 1.2, 23], ['salzrippe', 0.277, -1, 17, 1.25, 23], ['salzrippe', 0.363, -1, 17, 1.2, 23], ['salzrippe', 0.388, -1, 17, 1.3, 23], ['salzrippe', 0.669, 1, 17, 1.25, 23], ['salzrippe', 0.704, 1, 17, 1.25, 23], ['salzrippe', 0.767, -1, 17, 1.2, 23], ['salzrippe', 0.824, -1, 18, 1.3, 23], ['salzrippe', 0.938, -1, 17, 1.15, 23], ['salzrippe', 0.977, 1, 17, 1.2, 23],
      ['hautgestell', 0.032, -1, 19, 1.15, 24], ['hautgestell', 0.349, -1, 19, 1.25, 24], ['hautgestell', 0.416, -1, 19, 1.2, 24], ['hautgestell', 0.614, 1, 19, 1.2, 24], ['hautgestell', 0.653, 1, 19, 1.25, 24], ['hautgestell', 0.716, 1, 19, 1.15, 24], ['hautgestell', 0.774, 1, 19, 1.25, 24], ['hautgestell', 0.854, -1, 19, 1.25, 24], ['hautgestell', 0.967, 1, 19, 1.2, 24],
      ['salzernter', 0.288, -1, 17.5, 1.3, 25], ['blasenwrack', 0.4, 1, 21.5, 1.22, 25], ['salzernter', 0.64, 1, 18, 1.25, 25], ['blasenwrack', 0.774, -1, 22, 1.3, 25], ['salzernter', 0.8445, -1, 17.5, 1.35, 25], ['blasenwrack', 0.496, -1, 21.5, 1.15, 25], ...row('saugglocke', 9, 27, 14, 0.85, 1.15, 19, 721), ...row('kondensatfall', 10, 18, 10, 0.85, 1.2, 15, 731)],
    walls: ['schlammwand', 1300, 4, 16, 0.6, 1.55, 41], loose: [['schlammkegel', 90, 19, 130, 0.55, 1.7, 16], ['gipskamm', 130, 9, 70, 0.55, 1.5, 8.4], ['gasnest', 18, 14, 44, 0.9, 1.2, 12.5]],
  },
} satisfies Record<string, Plan>);
Object.assign(REACH, { kesselhaus: 10, gipskamm: 9, rinnenberg: 18.5, schlammkegel: 19, stempelpumpe: 11 });
Object.assign(LIFT, { siedeturm: 9, kesselhaus: 7, rippentank: 6, rinnenwand: 10, sinterbecken: 3.5, rinnenberg: 6, rohrbruecke: 8, stempelpumpe: 6, blasenturm: 6, glockenhaus: 3, gasnest: 5, schlammwand: 10, schlammkegel: 3, gipskamm: 1.6, kondensatfall: 5, saugglocke: 7, siedepfannen: 2.6, schlackekipper: 2.6, salzernter: 2.6, blasenwrack: 2.6, schlammdom: 4, blasenherde: 2.4, salzrippe: 3, hautgestell: 2.6 });
Object.assign(FAR, { rohrbruecke: 2600, rinnenberg: 3400, saugglocke: 2800, schlammkegel: 2600, rippentank: 2000, stempelpumpe: 2000, siedepfannen: 2200, schlackekipper: 2000, salzernter: 2200, blasenwrack: 2400, schlammdom: 3400, blasenherde: 3200, salzrippe: 2200, hautgestell: 2200 });
