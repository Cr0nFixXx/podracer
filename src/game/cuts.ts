// ===== What the land beside a road is, stretch by stretch: data only (2026-12-28, a file of its own since 2026-12-30) =====
// `canyon.ts` turns it into walls and ground. `riverCourse.ts` asks it as well: where a valley is wide a pod may leave the road, in a gorge it may not.

/** metres from the road edge to the foot of the wall · height of the plateau over the region of the road · depth of an abyss beside the road ·
 *  how much the foot wanders (share) */
export type Cut = readonly [foot: number, high: number, fall: number, vary: number];
export const CUTS = {
  /** slot: rock at both elbows */ S: [2.2, 80, 0, 0.5],
  /** gorge: a few metres of rubble, then the wall */ G: [9, 66, 0, 0.6],
  /** terraces */ T: [25, 58, 0, 0.55],
  /** valley with a floor of its own */ V: [54, 58, 0, 0.5],
  /** basin, walls far away */ B: [150, 64, 0, 0.3],
  /** room for stands, pits and crowds */ A: [128, 60, 0, 0.12],
  /** ledge: the ground falls away, the far wall stands across the abyss */ D: [150, 54, 48, 0.22],
  /** out on the plateau */ O: [230, 34, 0, 0.3],
} satisfies Record<string, Cut>;
export type Kind = keyof typeof CUTS;
/** High mountains (Ando Prime, 2026-12-29): the same kinds of country, but what stands at the road is a band of slate and no wall up to a plateau.
 *  Above it the land goes on rising (`Alps`): snow slopes, ribs, a ridge, a summit. */
export const ALPINE = {
  S: [3, 27, 0, 0.5], G: [11, 21, 0, 0.6], T: [30, 13, 0, 0.55], V: [62, 6, 0, 0.5], B: [150, 7, 0, 0.3], A: [128, 6, 0, 0.12], D: [150, 11, 64, 0.22], O: [230, 4, 0, 0.3],
} satisfies Record<Kind, Cut>;
/** Limestone in the rain forest (Baroonda, 2026-12-30): lower walls than the desert, and on the plateau stand towers with steep sides (`tower` in terrain.ts). */
export const KARST = {
  S: [2.6, 50, 0, 0.5], G: [10, 44, 0, 0.6], T: [27, 33, 0, 0.55], V: [50, 35, 0, 0.5], B: [140, 38, 0, 0.3], A: [118, 28, 0, 0.14], D: [150, 26, 20, 0.22], O: [230, 18, 0, 0.3],
} satisfies Record<Kind, Cut>;
/** An ice cap (Ilum, 2027-01-01, plan steps 2RA and 2RB): the road runs in crevasses and between breaks of the glacier. Low walls, but they stand straight up,
 *  and what lies on top is flat and wide, so that the sky is never far (`cap` in terrain.ts). */
export const GLACIAL = {
  S: [2.5, 42, 0, 0.5], G: [9, 34, 0, 0.6], T: [25, 23, 0, 0.55], V: [54, 19, 0, 0.5], B: [150, 15, 0, 0.3], A: [126, 13, 0, 0.12], D: [150, 15, 44, 0.22], O: [230, 7, 0, 0.3],
} satisfies Record<Kind, Cut>;
/** `peak`: height of a summit over the band of rock, m · `spur`: height of the ribs that run down from it · `width`: distance from one summit to the
 *  next · `run`: metres behind the band at which half of the height is reached */
export interface Alps { peak: number; spur: number; width: number; run: number }
/** from this fraction of the course on: left, right */
export type Stretch = readonly [at: number, left: Kind, right: Kind];

/** How the rock of a course breaks. `bed`: thickness of a bed, m · `bench`: width of the steps · `talus`: height of the rubble (share) ·
 *  `flute`: depth of the open joints, m · `relief`: how far soft beds stand back · `notch`: share of side valleys ·
 *  `joint`: width of a pillar between two joints, m */
export interface RockStyle { bed: number; bench: number; talus: number; flute: number; relief: number; notch: number; joint: number; seed: number }

export const PLANS: Record<string, { stretches: Stretch[]; style: RockStyle; alps?: Alps; karst?: true; glacial?: true }> = {
  // a river has cut this one: broad steps, long fans of rubble, two basins of salt and sand between the gorges
  boonta: { style: { bed: 3.1, bench: 1.15, talus: 0.24, flute: 0.7, relief: 1, notch: 0.5, joint: 9.5, seed: 11 }, stretches: [
    [0, 'A', 'A'], [0.022, 'V', 'T'], [0.05, 'T', 'V'], [0.086, 'G', 'G'], [0.105, 'S', 'S'], [0.2, 'T', 'G'], [0.215, 'S', 'S'], [0.276, 'G', 'D'], [0.305, 'D', 'T'], [0.33, 'D', 'D'], [0.363, 'T', 'T'],
    [0.386, 'S', 'S'], [0.433, 'B', 'V'], [0.47, 'B', 'B'], [0.532, 'T', 'D'], [0.578, 'D', 'D'], [0.617, 'V', 'G'], [0.63, 'D', 'S'], [0.664, 'V', 'S'], [0.716, 'V', 'V'], [0.75, 'T', 'V'], [0.78, 'V', 'T'], [0.8, 'S', 'S'], [0.886, 'V', 'V'], [0.905, 'D', 'D'], [0.972, 'A', 'A']] },
  // the town lives on a shelf half way up the wall: rock on one side, nothing on the other
  mosespa: { style: { bed: 1.7, bench: 0.55, talus: 0.1, flute: 0.35, relief: 1.35, notch: 0.75, joint: 5.2, seed: 53 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'V'], [0.056, 'T', 'D'], [0.09, 'T', 'T'], [0.1, 'S', 'D'], [0.139, 'S', 'V'], [0.164, 'S', 'D'], [0.19, 'T', 'V'], [0.221, 'V', 'T'], [0.25, 'T', 'D'], [0.265, 'S', 'D'], [0.325, 'T', 'T'], [0.352, 'V', 'B'], [0.4, 'B', 'B'], [0.438, 'S', 'S'], [0.476, 'G', 'G'],
    [0.49, 'T', 'G'], [0.52, 'S', 'S'], [0.62, 'G', 'G'], [0.638, 'D', 'T'], [0.686, 'D', 'D'], [0.72, 'D', 'V'], [0.754, 'V', 'D'], [0.79, 'G', 'G'], [0.872, 'V', 'V'], [0.93, 'V', 'A'], [0.955, 'A', 'A']] },
  // from the high plateau down through sheer red rock to the dunes
  dunepass: { style: { bed: 5.4, bench: 0.4, talus: 0.15, flute: 1.7, relief: 0.8, notch: 0.35, joint: 14, seed: 97 }, stretches: [
    [0, 'O', 'O'], [0.045, 'D', 'T'], [0.088, 'S', 'S'], [0.136, 'D', 'G'], [0.19, 'G', 'V'], [0.238, 'S', 'S'], [0.306, 'T', 'D'], [0.35, 'V', 'V'], [0.4, 'D', 'T'], [0.43, 'V', 'G'], [0.478, 'S', 'S'], [0.556, 'G', 'D'], [0.608, 'S', 'S'],
    [0.711, 'T', 'V'], [0.74, 'D', 'T'], [0.773, 'S', 'G'], [0.816, 'V', 'B'], [0.85, 'B', 'B'], [0.93, 'A', 'A']] },
  // round the summit of a glacier mountain: out of the terrace of the start, along a drop, through two clefts, over the lake and back
  frost: { alps: { peak: 640, spur: 200, width: 1180, run: 225 }, style: { bed: 2.6, bench: 3.1, talus: 0.36, flute: 1.0, relief: 0.8, notch: 0.65, joint: 7.5, seed: 131 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'D'], [0.05, 'S', 'S'], [0.072, 'G', 'T'], [0.095, 'S', 'G'], [0.122, 'B', 'V'], [0.16, 'V', 'B'], [0.182, 'G', 'G'], [0.194, 'S', 'S'], [0.22, 'T', 'D'], [0.258, 'V', 'T'], [0.284, 'D', 'D'], [0.318, 'D', 'T'],
    [0.344, 'S', 'V'], [0.38, 'D', 'D'], [0.4, 'G', 'G'], [0.438, 'V', 'G'], [0.49, 'B', 'B'], [0.566, 'T', 'G'], [0.602, 'G', 'S'], [0.644, 'S', 'G'], [0.69, 'V', 'D'], [0.74, 'G', 'V'], [0.774, 'S', 'S'], [0.808, 'G', 'T'], [0.835, 'D', 'V'], [0.87, 'T', 'D'],
    [0.9, 'V', 'T'], [0.95, 'A', 'A']] },
  // from the high lake down the gorge the storm has made, teeth of slate on both sides, to the pass over the clouds
  howler: { alps: { peak: 720, spur: 235, width: 940, run: 185 }, style: { bed: 3.9, bench: 2.2, talus: 0.28, flute: 1.9, relief: 0.7, notch: 0.5, joint: 10.5, seed: 173 }, stretches: [
    [0, 'A', 'A'], [0.02, 'T', 'V'], [0.039, 'B', 'B'], [0.111, 'V', 'T'], [0.15, 'D', 'D'], [0.18, 'S', 'G'], [0.205, 'S', 'S'], [0.23, 'D', 'D'], [0.248, 'G', 'S'], [0.27, 'T', 'G'], [0.278, 'S', 'S'], [0.308, 'D', 'T'], [0.342, 'D', 'D'], [0.362, 'S', 'S'],
    [0.392, 'G', 'T'], [0.423, 'S', 'G'], [0.44, 'T', 'D'], [0.453, 'S', 'S'], [0.471, 'D', 'G'], [0.492, 'S', 'S'], [0.515, 'V', 'D'], [0.55, 'S', 'S'], [0.583, 'S', 'G'], [0.604, 'G', 'S'], [0.62, 'D', 'V'], [0.67, 'D', 'D'], [0.71, 'T', 'V'], [0.742, 'B', 'V'],
    [0.78, 'V', 'B'], [0.804, 'V', 'T'], [0.84, 'G', 'D'], [0.88, 'G', 'G'], [0.908, 'S', 'S'], [0.944, 'T', 'V'], [0.97, 'A', 'A']] },
  // down from the highland with the river (river.ts): it keeps the valley on its own side, the forest wall stands on the other
  jungle: { karst: true, style: { bed: 4.4, bench: 1.5, talus: 0.2, flute: 1.6, relief: 1.1, notch: 0.62, joint: 7.8, seed: 211 }, stretches: [
    [0, 'A', 'A'], [0.02, 'T', 'V'], [0.043, 'G', 'G'], [0.082, 'T', 'G'], [0.107, 'G', 'V'], [0.126, 'B', 'B'], [0.187, 'G', 'T'], [0.205, 'G', 'V'], [0.262, 'T', 'G'], [0.3, 'G', 'G'], [0.343, 'T', 'V'], [0.389, 'G', 'T'], [0.4, 'S', 'V'], [0.438, 'G', 'G'],
    [0.48, 'T', 'T'], [0.497, 'D', 'D'], [0.525, 'T', 'G'], [0.569, 'G', 'V'], [0.6, 'G', 'G'], [0.66, 'T', 'G'], [0.7, 'G', 'V'], [0.726, 'V', 'G'], [0.741, 'S', 'V'], [0.775, 'T', 'G'], [0.791, 'G', 'V'], [0.825, 'G', 'G'], [0.862, 'T', 'S'], [0.882, 'G', 'V'],
    [0.922, 'V', 'T'], [0.935, 'T', 'V'], [0.964, 'A', 'A']] },
  // twice through the middle of the forest (step 2OB): out of the clearing into the swamp, past the stone head, over and under its own way. Where it
  // climbs it breaks out of the forest and looks across it from its bridges, where it falls the walls close in. Pillars stand close, the beds are thin
  canopy: { karst: true, style: { bed: 3.3, bench: 1.0, talus: 0.16, flute: 2.1, relief: 1.35, notch: 0.7, joint: 6.2, seed: 241 }, stretches: [
    [0, 'A', 'A'], [0.022, 'T', 'V'], [0.045, 'B', 'B'], [0.099, 'G', 'G'], [0.1265, 'D', 'D'], [0.143, 'V', 'T'], [0.17, 'G', 'V'], [0.191, 'D', 'D'], [0.2075, 'G', 'T'], [0.222, 'T', 'B'], [0.2535, 'D', 'D'], [0.286, 'G', 'V'], [0.3065, 'T', 'G'],
    [0.32, 'V', 'T'], [0.352, 'T', 'V'], [0.369, 'V', 'G'], [0.398, 'T', 'T'], [0.405, 'G', 'V'], [0.423, 'T', 'G'], [0.441, 'G', 'S'], [0.461, 'S', 'T'], [0.478, 'D', 'D'], [0.496, 'V', 'G'], [0.5395, 'S', 'S'], [0.6, 'G', 'T'], [0.625, 'T', 'V'],
    [0.65, 'G', 'B'], [0.697, 'T', 'G'], [0.728, 'G', 'G'], [0.805, 'G', 'V'], [0.832, 'T', 'V'], [0.857, 'S', 'D'], [0.879, 'V', 'G'], [0.905, 'T', 'T'], [0.9215, 'G', 'V'], [0.9395, 'S', 'S'], [0.969, 'G', 'G'], [0.985, 'A', 'A']] },
  // down through the tongue of a glacier (step 2RA): out of the lee of an ice break, along its crevasses, round and round inside it, over the lake at its
  // foot, and at 90 % through the cleft where the ice stands closest. Joints that run through many layers and slanting planes across them, for ice breaks in towers
  crystal: { glacial: true, style: { bed: 6.2, bench: 0.34, talus: 0.13, flute: 2.5, relief: 0.8, notch: 0.34, joint: 7.4, seed: 271 }, stretches: [
    [0, 'A', 'A'], [0.02, 'S', 'S'], [0.055, 'G', 'T'], [0.066, 'D', 'G'], [0.086, 'V', 'V'], [0.105, 'T', 'G'], [0.118, 'V', 'S'], [0.135, 'B', 'T'], [0.156, 'S', 'S'], [0.19, 'D', 'T'], [0.205, 'G', 'S'], [0.221, 'S', 'V'], [0.236, 'T', 'B'],
    [0.252, 'G', 'D'], [0.267, 'T', 'V'], [0.284, 'S', 'S'], [0.326, 'G', 'G'], [0.35, 'B', 'V'], [0.366, 'S', 'T'], [0.376, 'V', 'D'], [0.39, 'D', 'D'], [0.404, 'T', 'T'], [0.414, 'D', 'D'], [0.431, 'V', 'B'], [0.456, 'B', 'S'], [0.474, 'T', 'G'],
    [0.485, 'D', 'D'], [0.511, 'V', 'S'], [0.526, 'T', 'V'], [0.56, 'D', 'G'], [0.576, 'G', 'T'], [0.6, 'T', 'B'], [0.621, 'D', 'D'], [0.645, 'V', 'G'], [0.66, 'S', 'S'], [0.766, 'T', 'D'], [0.781, 'B', 'B'], [0.82, 'V', 'T'], [0.845, 'D', 'D'],
    [0.868, 'S', 'S'], [0.94, 'T', 'V'], [0.957, 'D', 'D'], [0.972, 'V', 'T'], [0.986, 'A', 'A']] },
  // three turns up a mountain of ice and straight down through all of them (step 2RB): mirror lake at the bottom, the dome of crystal inside, the ridge on top
  prism: { glacial: true, style: { bed: 5.2, bench: 0.62, talus: 0.18, flute: 2.1, relief: 0.9, notch: 0.4, joint: 6.6, seed: 307 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'T'], [0.045, 'T', 'V'], [0.06, 'G', 'B'], [0.08, 'B', 'B'], [0.128, 'V', 'G'], [0.148, 'T', 'V'], [0.165, 'G', 'S'], [0.18, 'D', 'D'], [0.205, 'V', 'T'], [0.22, 'D', 'D'], [0.232, 'S', 'S'], [0.279, 'D', 'D'],
    [0.305, 'G', 'V'], [0.325, 'T', 'S'], [0.345, 'B', 'G'], [0.375, 'V', 'T'], [0.4, 'D', 'D'], [0.425, 'T', 'S'], [0.44, 'D', 'V'], [0.458, 'G', 'G'], [0.475, 'S', 'S'], [0.49, 'D', 'T'], [0.505, 'S', 'S'], [0.59, 'V', 'D'], [0.612, 'D', 'D'],
    [0.635, 'S', 'T'], [0.65, 'G', 'V'], [0.67, 'T', 'B'], [0.695, 'D', 'D'], [0.7125, 'S', 'S'], [0.74, 'G', 'V'], [0.755, 'D', 'T'], [0.775, 'S', 'G'], [0.785, 'S', 'S'], [0.8, 'S', 'V'], [0.815, 'V', 'D'], [0.83, 'S', 'S'], [0.845, 'B', 'G'],
    [0.87, 'S', 'V'], [0.885, 'G', 'T'], [0.905, 'D', 'D'], [0.925, 'V', 'B'], [0.95, 'T', 'V'], [0.97, 'G', 'T'], [0.985, 'A', 'A']] },
};

/** what lies on a side (0 left, 1 right) of the main road at a share of the course, undefined = the course has no plan */
export function kindAt(id: string | undefined, f: number, side: 0 | 1): Kind | undefined { const q = id ? PLANS[id] : undefined; if (!q) return undefined; let k: Kind = q.stretches[0][side ? 2 : 1]; for (const s of q.stretches) if (f >= s[0]) k = s[side ? 2 : 1]; return k; }
