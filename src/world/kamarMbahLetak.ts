import { KAMAR_MBAH } from './layout';
export { SAJADAH } from './layout';

// Ukuran kamar Mbah dalam koordinat rumah (u ke kanan, v ke depan). Tanpa Three.js.
const { u0, u1, v0, v1 } = KAMAR_MBAH;
export const LANTAI = 0.3, LANGIT = 2.72;
/** Celah pintu di antara TV dan meja makan, dan yang digeser supaya celahnya kosong. */
export const PINTU_KAMAR = { u0: 0.66, u1: 1.3, atas: 2.2, u: 0.98, v: v1 - 0.06 };
export const DIPAN = { u: -0.98, v: -4.58, w: 0.92, d: 1.94, atas: 0.74 }, LEMARI = { u: 1.15, v: -5.2, w: 0.38, d: 0.7, h: 1.02 };
type Balok = [w: number, d: number, u: number, v: number, h: number];
const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
/** Benda yang bisa tersenggol di kamar. */
export const BENDA_KAMAR: Balok[] = [[DIPAN.w, DIPAN.d, DIPAN.u, DIPAN.v, 0.8], [LEMARI.w, LEMARI.d, LEMARI.u, LEMARI.v, LEMARI.h]];
/** Pengganti dinding belakang rumah: tebal di kiri dan kanan kamar, tipis di samping pintunya. `X` = setengah lebar rumah. */
export const dindingKamar = (X: number): Balok[] => [
  [X + 1 + u0, 1, (u0 - X - 1) / 2, v1 - 0.5, 6], [X + 1 - PINTU_KAMAR.u1, 1, (PINTU_KAMAR.u1 + X + 1) / 2, v1 - 0.5, 6], [PINTU_KAMAR.u0 - u0, 0.12, (u0 + PINTU_KAMAR.u0) / 2, v1 - 0.06, 6],
  [1, v1 - v0, u0 - 0.5, mv, 6], [1, v1 - v0, u1 + 0.5, mv, 6], [u1 - u0 + 2, 1, mu, v0 - 0.5, 6], ...BENDA_KAMAR,
];
/** Jarak dari titik ke tepi benda terdekat di kamar. */
export const jarakBenda = (u: number, v: number) => Math.min(...BENDA_KAMAR.map(([w, d, x, z]) => Math.hypot(Math.max(0, Math.abs(u - x) - w / 2), Math.max(0, Math.abs(v - z) - d / 2))));
export const diKamarMbah = (u: number, v: number) => u > u0 - 0.1 && u < u1 + 0.1 && v > v0 - 0.1 && v < v1;
