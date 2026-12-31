// ===== What stands along the two courses of the lava world (step 2NR, 2026-12-30) =====
// All shapes are our own, modelled in Blender (tools/blender/mustafar.py), and no part stands on both courses.
// Magma-Inferno, the casting works: machines that have cast rings of melt for decades without anybody watching. Pale ceramic with a blue glaze against black basalt, no windows.
// Walls of columns, cones welded together from splashes, ropes of cooled lava. Only the melt gives light.
// Aschefall-Sprint, the keepers of the gauge: people who have measured for generations how high the ash stands. When it stands too high they build another storey on top.
// Tuff, steep roofs, sails that filter the wind, black glass.
// The way of finding places is the one of the ocean world (`PLANS` in aquilaris.ts), the places from before (magma.ts, ashfall.ts) stay. Looks only.
import type { TrackData } from '../trackBuilder';
import { FAR, LIFT, PLANS, REACH, type Plan } from './aquilaris';
import { ashfallPlaces } from './ashfall';
import { magmaPlaces } from './magma';
import { row, towers } from './malastare';

export const onCast = (td: TrackData) => td.def?.id === 'magma', onAsh = (td: TrackData) => td.def?.id === 'ashfall', onMustafar = (td: TrackData) => onCast(td) || onAsh(td);

Object.assign(PLANS, {
  magma: {
    name: 'Das Gusswerk', rib: 'kachelrippe', bare: true, snug: true, avoid: magmaPlaces, fringe: [['stricklava', 0.55, 0.55, 1.4, 4.1], ['basaltstumpf', 1, 0.5, 1.35, 3.8]],
    tower: 'giessturm', house: ['formkasten', 'schildkuppel', 'formkasten'], gate: 'tiegeltor', lamp: 'glutlampe', towers: towers(24, 26, 0.88, 1.22, 811), gates: [0.028, 0.135, 0.225, 0.29, 0.385, 0.475, 0.585, 0.7, 0.8, 0.945],
    // (2NS: two places that tell a story, three times each round the course, on a base of rock nine metres deep, because the land beside the road lies low; the last number keeps walls and towers away)
    extra: [['fehlguss', 0.154, 1, 23, 1.1, 25], ['ringstapel', 0.2566, -1, 22, 1.15, 25], ['fehlguss', 0.5375, -1, 23, 1.15, 25], ['ringstapel', 0.624, 1, 22, 1.1, 25], ['fehlguss', 0.9535, 1, 23, 1.15, 25], ['ringstapel', 0.8509, 1, 22, 1.15, 25], ...row('schmelzrinne', 14, 20, 12, 0.88, 1.2, 22, 821), ...row('ringguss', 11, 21, 12, 0.85, 1.15, 20, 831)],
    walls: ['orgelwand', 1300, 4, 16, 0.6, 1.5, 41], loose: [['spratzkegel', 80, 17, 130, 0.55, 1.7, 14], ['basaltfaecher', 80, 17, 120, 0.55, 1.6, 14.5], ['schildkuppel', 16, 14, 44, 0.9, 1.2, 13]],
  },
  ashfall: {
    name: 'Die Pegelwärter', rib: 'tuffrippe', bare: true, snug: true, avoid: ashfallPlaces, fringe: [['bimsfeld', 0.55, 0.45, 1.4, 4.2], ['glasbruch', 1, 0.5, 1.3, 3.7]],
    tower: 'pegelturm', house: ['aschehaus', 'filterhaus', 'aschehaus'], gate: 'pegeltor', lamp: 'aschelaterne', towers: towers(24, 25, 0.88, 1.25, 911), gates: [0.03, 0.125, 0.22, 0.345, 0.425, 0.53, 0.59, 0.69, 0.8, 0.885],
    // (2NS: two places that tell a story, three times each round the course, on a base of rock nine metres deep, because the land beside the road lies low; the last number keeps walls and towers away)
    extra: [['ascheschacht', 0.1463, 1, 24, 1.05, 25], ['aschepflug', 0.344, 1, 20, 1.15, 25], ['ascheschacht', 0.5391, -1, 24, 1.1, 25], ['aschepflug', 0.6718, -1, 20, 1.2, 25], ['ascheschacht', 0.9346, -1, 24, 1.05, 25], ['aschepflug', 0.8262, 1, 20, 1.15, 25], ...row('arkade', 10, 19, 14, 0.9, 1.2, 23, 921), ...row('bombenkrater', 10, 20, 20, 0.75, 1.15, 17, 931)],
    walls: ['tuffwand', 1300, 4, 16, 0.6, 1.55, 41], loose: [['glasfluegel', 100, 13, 140, 0.55, 1.8, 11], ['fumarolen', 70, 11, 80, 0.65, 1.6, 9.6], ['filterhaus', 14, 14, 36, 0.9, 1.15, 13]],
  },
} satisfies Record<string, Plan>);
Object.assign(REACH, { basaltfaecher: 17, glasfluegel: 12, spratzkegel: 15, filterhaus: 10, formkasten: 11, giessturm: 16 });
Object.assign(LIFT, { giessturm: 8, formkasten: 6, schildkuppel: 6, orgelwand: 10, spratzkegel: 4, basaltfaecher: 3, schmelzrinne: 8, ringguss: 0.8, pegelturm: 8, aschehaus: 4.5, filterhaus: 4.5, tuffwand: 10, glasfluegel: 1.6, fumarolen: 1.5, arkade: 5, bombenkrater: 1, fehlguss: 8.6, ringstapel: 8.6, ascheschacht: 8.6, aschepflug: 8.6 });
Object.assign(FAR, { schmelzrinne: 2600, ringguss: 2000, spratzkegel: 2600, basaltfaecher: 2400, glasfluegel: 2800, arkade: 1800, fumarolen: 1600, fehlguss: 2600, ringstapel: 2600, ascheschacht: 2200, aschepflug: 2400 });
