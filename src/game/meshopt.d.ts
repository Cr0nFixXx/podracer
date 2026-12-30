// three ships this library without types. Only what levelBake.ts calls.
declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  type Flag = 'LockBorder' | 'ErrorAbsolute' | 'Sparse' | 'Prune' | 'Regularize' | 'Permissive';
  export const MeshoptSimplifier: {
    ready: Promise<void>; supported: boolean;
    getScale(positions: Float32Array, stride: number): number;
    simplify(indices: Uint32Array, positions: Float32Array, stride: number, target: number, error: number, flags?: Flag[]): [Uint32Array, number];
    simplifyWithAttributes(indices: Uint32Array, positions: Float32Array, stride: number, attributes: Float32Array, attributeStride: number, weights: number[], lock: Uint8Array | null, target: number, error: number, flags?: Flag[]): [Uint32Array, number];
  };
}
