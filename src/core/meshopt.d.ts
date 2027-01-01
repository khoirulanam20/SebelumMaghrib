// @types/three belum menyediakan tipe untuk berkas ini.
declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    /** Untuk tiap titik: indeks titik pertama yang posisinya sama. */
    generatePositionRemap(positions: Float32Array, stride: number): Uint32Array;
    simplifyWithAttributes(indices: Uint32Array, positions: Float32Array, stride: number, attributes: Float32Array, attributeStride: number, weights: number[], lock: Uint8Array | null, targetCount: number, targetError: number, flags?: string[]): [Uint32Array, number];
    simplify(indices: Uint32Array, positions: Float32Array, stride: number, targetCount: number, targetError: number, flags?: string[]): [Uint32Array, number];
  };
}
