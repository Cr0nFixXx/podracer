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
/** Sulphur badlands over a field of methane (Malastare, 2027-01-01, plan step 2S): broad steps that rain has washed into gullies. Low on purpose: the
 *  columns and torches of the works stand above the rim, and a driver always sees where the next fire burns. An abyss reaches down to the methane. */
export const BADLAND = {
  S: [2.6, 36, 0, 0.5], G: [10, 31, 0, 0.6], T: [24, 25, 0, 0.6], V: [56, 23, 0, 0.5], B: [165, 25, 0, 0.35], A: [132, 18, 0, 0.14], D: [150, 19, 42, 0.25], O: [235, 13, 0, 0.35],
} satisfies Record<Kind, Cut>;
/** A field of lava that has cooled into columns and split open (Mustafar, 2027-01-01, plan step 2S). The deep places end in the sea of lava. */
export const BASALT = {
  S: [2.5, 64, 0, 0.5], G: [9, 53, 0, 0.6], T: [24, 41, 0, 0.55], V: [52, 40, 0, 0.5], B: [150, 45, 0, 0.3], A: [128, 30, 0, 0.12], D: [150, 36, 56, 0.22], O: [230, 20, 0, 0.3],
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

export type Land = 'badland' | 'basalt';
export const PLANS: Record<string, { stretches: Stretch[]; style: RockStyle; alps?: Alps; karst?: true; glacial?: true; land?: Land }> = {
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
  // downhill through washed-out sulphur: terraces at the fast parts, gullies close in at the elbows, two lakes of methane and the deep cut of the old mine
  malastare: { land: 'badland', style: { bed: 2.2, bench: 1.9, talus: 0.3, flute: 0.55, relief: 0.9, notch: 0.72, joint: 10.5, seed: 331 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'T'], [0.042, 'T', 'V'], [0.058, 'G', 'T'], [0.068, 'V', 'V'], [0.078, 'D', 'D'], [0.096, 'T', 'G'], [0.106, 'G', 'S'], [0.118, 'S', 'S'], [0.166, 'G', 'G'], [0.176, 'S', 'S'], [0.198, 'T', 'V'], [0.215, 'V', 'T'],
    [0.235, 'D', 'V'], [0.264, 'G', 'D'], [0.305, 'T', 'V'], [0.322, 'G', 'T'], [0.338, 'D', 'D'], [0.368, 'V', 'T'], [0.395, 'T', 'G'], [0.408, 'D', 'V'], [0.437, 'T', 'T'], [0.452, 'B', 'B'], [0.503, 'S', 'S'], [0.536, 'T', 'V'], [0.555, 'G', 'T'],
    [0.574, 'S', 'S'], [0.606, 'T', 'G'], [0.625, 'V', 'T'], [0.645, 'B', 'B'], [0.692, 'V', 'T'], [0.706, 'D', 'D'], [0.722, 'G', 'T'], [0.742, 'T', 'V'], [0.762, 'V', 'G'], [0.778, 'D', 'T'], [0.8, 'T', 'G'], [0.815, 'G', 'V'], [0.835, 'V', 'T'],
    [0.856, 'T', 'V'], [0.868, 'S', 'S'], [0.898, 'G', 'T'], [0.912, 'V', 'V'], [0.932, 'T', 'G'], [0.945, 'A', 'A'], [0.968, 'V', 'T'], [0.984, 'A', 'A']] },
  // round the derby: the same rock, older and more worn; over the roofs of the works on bridges, down to the lake and through the swamp
  methane: { land: 'badland', style: { bed: 1.8, bench: 2.5, talus: 0.36, flute: 0.4, relief: 1.1, notch: 0.8, joint: 8.2, seed: 367 }, stretches: [
    [0, 'A', 'A'], [0.022, 'T', 'V'], [0.04, 'V', 'T'], [0.06, 'G', 'V'], [0.078, 'D', 'D'], [0.106, 'V', 'T'], [0.125, 'T', 'V'], [0.139, 'D', 'D'], [0.166, 'T', 'T'], [0.18, 'G', 'V'], [0.189, 'S', 'S'], [0.264, 'B', 'B'], [0.302, 'V', 'T'],
    [0.312, 'D', 'G'], [0.33, 'G', 'T'], [0.348, 'T', 'V'], [0.361, 'S', 'S'], [0.384, 'V', 'G'], [0.398, 'T', 'T'], [0.41, 'S', 'S'], [0.436, 'T', 'V'], [0.452, 'V', 'T'], [0.465, 'D', 'D'], [0.48, 'V', 'T'], [0.492, 'T', 'G'], [0.508, 'G', 'T'],
    [0.528, 'D', 'D'], [0.549, 'T', 'G'], [0.56, 'S', 'S'], [0.588, 'V', 'T'], [0.606, 'T', 'V'], [0.624, 'B', 'V'], [0.645, 'V', 'V'], [0.66, 'T', 'S'], [0.678, 'S', 'S'], [0.701, 'G', 'T'], [0.718, 'V', 'V'], [0.729, 'D', 'D'], [0.745, 'B', 'B'],
    [0.79, 'T', 'V'], [0.808, 'V', 'T'], [0.826, 'V', 'V'], [0.845, 'T', 'G'], [0.858, 'S', 'S'], [0.884, 'G', 'T'], [0.898, 'D', 'D'], [0.926, 'S', 'V'], [0.955, 'G', 'T'], [0.968, 'A', 'A']] },
  // into the crater and out again: between the works in wide valleys, across the lake of lava, through the long cleft and over the sea of lava on bridges
  magma: { land: 'basalt', style: { bed: 5.4, bench: 0.75, talus: 0.17, flute: 0.95, relief: 0.62, notch: 0.34, joint: 12.5, seed: 401 }, stretches: [
    [0, 'A', 'A'], [0.02, 'T', 'V'], [0.034, 'G', 'T'], [0.05, 'T', 'S'], [0.074, 'V', 'S'], [0.096, 'V', 'T'], [0.108, 'B', 'B'], [0.186, 'T', 'V'], [0.2, 'G', 'T'], [0.218, 'V', 'G'], [0.231, 'G', 'V'], [0.246, 'T', 'V'], [0.262, 'V', 'T'],
    [0.277, 'D', 'D'], [0.29, 'G', 'G'], [0.299, 'S', 'S'], [0.33, 'G', 'S'], [0.345, 'S', 'G'], [0.36, 'G', 'S'], [0.378, 'S', 'S'], [0.392, 'S', 'G'], [0.412, 'G', 'S'], [0.43, 'S', 'G'], [0.446, 'G', 'S'], [0.458, 'V', 'T'], [0.472, 'B', 'V'],
    [0.5, 'D', 'D'], [0.518, 'V', 'B'], [0.537, 'S', 'S'], [0.568, 'T', 'G'], [0.577, 'S', 'S'], [0.614, 'S', 'V'], [0.637, 'G', 'D'], [0.648, 'D', 'D'], [0.678, 'T', 'V'], [0.698, 'V', 'T'], [0.714, 'G', 'V'], [0.727, 'D', 'D'], [0.78, 'T', 'V'],
    [0.797, 'G', 'T'], [0.815, 'V', 'G'], [0.833, 'T', 'V'], [0.847, 'S', 'S'], [0.914, 'G', 'T'], [0.926, 'T', 'S'], [0.94, 'V', 'T'], [0.96, 'T', 'V'], [0.978, 'A', 'A']] },
  // down the flank of the mountain: ash on the steps, one long fall of the land, bridges over lava, the lake at the bottom and the cleft to the finish
  ashfall: { land: 'basalt', style: { bed: 4.7, bench: 1.25, talus: 0.25, flute: 0.8, relief: 0.75, notch: 0.45, joint: 10.5, seed: 443 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'T'], [0.036, 'T', 'V'], [0.049, 'D', 'D'], [0.074, 'S', 'G'], [0.088, 'S', 'S'], [0.12, 'T', 'V'], [0.136, 'V', 'T'], [0.154, 'T', 'V'], [0.168, 'G', 'T'], [0.184, 'T', 'V'], [0.2, 'V', 'G'], [0.21, 'S', 'S'],
    [0.284, 'S', 'V'], [0.3, 'G', 'S'], [0.312, 'D', 'D'], [0.33, 'T', 'G'], [0.346, 'D', 'D'], [0.396, 'V', 'T'], [0.412, 'B', 'V'], [0.438, 'V', 'B'], [0.46, 'T', 'V'], [0.478, 'G', 'T'], [0.489, 'D', 'D'], [0.51, 'V', 'G'], [0.53, 'T', 'V'],
    [0.55, 'G', 'T'], [0.565, 'T', 'G'], [0.58, 'V', 'T'], [0.594, 'G', 'V'], [0.606, 'S', 'V'], [0.628, 'S', 'T'], [0.646, 'B', 'B'], [0.714, 'T', 'G'], [0.732, 'V', 'T'], [0.75, 'D', 'V'], [0.768, 'G', 'T'], [0.786, 'T', 'G'], [0.797, 'S', 'S'],
    [0.822, 'V', 'T'], [0.845, 'T', 'V'], [0.862, 'G', 'T'], [0.874, 'S', 'S'], [0.9, 'V', 'S'], [0.917, 'S', 'S'], [0.957, 'G', 'T'], [0.968, 'V', 'V'], [0.976, 'A', 'A']] },
};

/** what lies on a side (0 left, 1 right) of the main road at a share of the course, undefined = the course has no plan */
export function kindAt(id: string | undefined, f: number, side: 0 | 1): Kind | undefined { const q = id ? PLANS[id] : undefined; if (!q) return undefined; let k: Kind = q.stretches[0][side ? 2 : 1]; for (const s of q.stretches) if (f >= s[0]) k = s[side ? 2 : 1]; return k; }
