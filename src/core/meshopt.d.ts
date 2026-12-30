// @types/three belum menyediakan tipe untuk berkas ini.
declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    /** Untuk tiap titik: indeks titik pertama yang posisinya sama. */
    generatePositionRemap(positions: Float32Array, stride: number): Uint32Array;
    simplify(indices: Uint32Array, positions: Float32Array, stride: number, targetCount: number, targetError: number, flags?: string[]): [Uint32Array, number];
  };
}
