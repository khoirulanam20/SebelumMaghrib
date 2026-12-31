import * as THREE from 'three';
import { kotak, lembar, rakit, silinder } from './benda';

// Benda di tangan untuk cerita buku utang. Semuanya dipegang di titik nol.
export const BENDA_UTANG = {
  /** Buku utang Mbah, tertutup dan terbuka. */
  bukuUtang: () => rakit([[kotak(0.108, 0.152, 0.005, 0, 0.064, -0.012), 0x7c2f2c], [kotak(0.1, 0.144, 0.018, 0.002, 0.064), 0xf6eed8], [kotak(0.108, 0.152, 0.005, 0, 0.064, 0.012), 0x7c2f2c], [kotak(0.06, 0.04, 0.001, 0.005, 0.084, 0.0152), 0xf3e4c0]]),
  bukuTerbuka: () => rakit([[kotak(0.206, 0.15, 0.005, 0, 0.064, -0.008), 0x7c2f2c], ...[-1, 1].flatMap((s): [THREE.BufferGeometry, number][] => [[kotak(0.096, 0.14, 0.011, s * 0.0495, 0.064), 0xf6eed8], ...[0, 1, 2, 3, 4, 5].map((i): [THREE.BufferGeometry, number] => [kotak(0.07 - (i % 3) * 0.012, 0.0035, 0.001, s * 0.048 - 0.004, 0.109 - i * 0.018, 0.006), 0x35508a])])]),
  /** Dua lembar seribuan yang disodorkan Pak RT. */
  duaRibu: () => rakit([-0.18, 0.18].flatMap((a, i) => lembar(0x4a7db5, 0, 0, a).map(([g, w]): [THREE.BufferGeometry, number] => [g.translate(0, 0, i * 0.003), w]))),
  /** Empat lembar seribuan. */
  empatRibu: () => rakit([-0.45, -0.15, 0.15, 0.45].flatMap((a, i) => lembar(0x4a7db5, 0, 0, a).map(([g, w]): [THREE.BufferGeometry, number] => [g.translate(0, 0, i * 0.003), w]))),
  /** Tujuh ribu yang dilipat kecil sekali. */
  tujuhRibu: () => rakit([[kotak(0.04, 0.026, 0.009, 0, 0.012, 0), 0x4a7db5], [kotak(0.036, 0.022, 0.0065, 0.002, 0.014, 0.006), 0x8a6a9c], [kotak(0.041, 0.003, 0.0095, 0, 0.002, 0), 0x2f5d94]]),
  /** Pegangan jeriken air di titik nol. */
  jeriken: () => rakit([[kotak(0.15, 0.022, 0.03, 0, 0, 0), 0x3f77ad], [kotak(0.022, 0.06, 0.03, -0.065, -0.03), 0x3f77ad], [kotak(0.022, 0.06, 0.03, 0.065, -0.03), 0x3f77ad], [kotak(0.24, 0.27, 0.14, 0, -0.19), 0x4a88c0], [kotak(0.2, 0.02, 0.142, 0, -0.12), 0x3f77ad], [kotak(0.2, 0.02, 0.142, 0, -0.26), 0x3f77ad], [silinder(0.024, 0.024, 0.035, 0.085, -0.045, 0, 10), 0xe9e4d4]]),
  /** Pegangannya di titik nol, tabungnya ke bawah. */
  pompa: () => rakit([[silinder(0.013, 0.013, 0.24, 0, 0, 0, 8).rotateZ(Math.PI / 2), 0x3a2d24], [silinder(0.007, 0.007, 0.2, 0, -0.1, 0, 8), 0xb9c0c4], [silinder(0.021, 0.021, 0.42, 0, -0.4, 0, 12), 0x3a74b8], [kotak(0.2, 0.014, 0.06, 0, -0.61), 0x4a4f55]]),
  kain: () => rakit([[kotak(0.3, 0.42, 0.03, 0, -0.17).rotateZ(0.08), 0x8d8778], [kotak(0.24, 0.36, 0.05, 0.03, -0.16).rotateZ(-0.1), 0x7f7a6c]]),
  kunci: () => rakit([[new THREE.TorusGeometry(0.014, 0.004, 6, 14).translate(0, 0.012, 0), 0xb8a04a], [kotak(0.006, 0.05, 0.004, 0, -0.026), 0xb8a04a], [kotak(0.014, 0.006, 0.004, 0.006, -0.046), 0xb8a04a], [kotak(0.012, 0.006, 0.004, 0.005, -0.034), 0xb8a04a]]),
  /** Kaleng biskuit tempat uang Mas Yanto. */
  kaleng: () => rakit([[silinder(0.058, 0.058, 0.11, 0, 0.03, 0, 16), 0xc8402f], [silinder(0.059, 0.059, 0.03, 0, 0.04, 0, 16), 0xf2d25a], [silinder(0.061, 0.061, 0.012, 0, 0.09, 0, 16), 0xb9c0c4]]),
  sprei: () => rakit([[kotak(0.5, 0.62, 0.012, 0, -0.29), 0xe9eef2], [kotak(0.5, 0.05, 0.014, 0, -0.52), 0x7fb0d8], [kotak(0.5, 0.05, 0.014, 0, -0.42), 0x7fb0d8]]),
  kapur: () => rakit([[silinder(0.006, 0.007, 0.055, 0, 0.012, 0, 8), 0xf7f5ee]]),
};
