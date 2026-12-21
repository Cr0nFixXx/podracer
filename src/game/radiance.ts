// Multipliers for indirect light and the visible upper atmosphere. A forest
// canopy is useful in reflections, but should not paint trees in the zenith.
export const SKY_GRADE: Record<string, [number, number]> = {
  desert: [0.42, 0.34], ice: [0.68, 0.39], lava: [1.09, 0.42],
  jungle: [0.75, 0.0], aquilaris: [0.48, 0.35], oovo: [0.88, 0.24],
  crystal: [1.04, 0.56], malastare: [1.03, 0.47], mesa: [0.96, 0.46],
};

// Inverse of round(log2(1 + 16 * radiance) * 25.5). The JPEG is a log
// container, not an sRGB colour map. Decode before filtering or convolution.
export const radianceValue = (code: number) => (2 ** (code / 25.5) - 1) / 16;