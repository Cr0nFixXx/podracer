// Types of the r187 copy (ssr187.js): only what the classic chain uses.
export function ssr(colorNode: unknown, depthNode: unknown, normalNode: unknown, options?: Record<string, unknown>): {
  resolutionScale: number; blurQuality: number; screenEdgeFadeBlack: boolean;
  quality: { value: number }; maxDistance: { value: number }; thickness: { value: number }; maxLuminance: { value: number };
  intensity: { value: number }; screenEdgeFade: { value: number };
  getTextureNode(): unknown; dispose(): void;
};
