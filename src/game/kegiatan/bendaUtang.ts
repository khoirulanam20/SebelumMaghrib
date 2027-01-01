import * as THREE from 'three';
import { bendaHalus, uangHalus } from '../../world/bendaHalus';
import { kotak, rakit, silinder } from './benda';

// Benda di tangan untuk cerita buku utang. Semuanya dipegang di titik nol.
export const BENDA_UTANG = {
  /** Buku utang Mbah, tertutup dan terbuka. */
  bukuUtang: () => bendaHalus('buku_utang'),
  bukuTerbuka: () => bendaHalus('buku_terbuka'),
  /** Dua lembar seribuan yang disodorkan Pak RT. */
  duaRibu: () => uangHalus([1000, -0.18], [1000, 0.18]),
  /** Empat lembar seribuan. */
  empatRibu: () => uangHalus([1000, -0.45], [1000, -0.15], [1000, 0.15], [1000, 0.45]),
  /** Tujuh ribu yang dilipat kecil sekali. */
  tujuhRibu: () => bendaHalus('uang_lipat'),
  /** Pegangan jeriken air di titik nol. */
  jeriken: () => rakit([[kotak(0.15, 0.022, 0.03, 0, 0, 0), 0x3f77ad], [kotak(0.022, 0.06, 0.03, -0.065, -0.03), 0x3f77ad], [kotak(0.022, 0.06, 0.03, 0.065, -0.03), 0x3f77ad], [kotak(0.24, 0.27, 0.14, 0, -0.19), 0x4a88c0], [kotak(0.2, 0.02, 0.142, 0, -0.12), 0x3f77ad], [kotak(0.2, 0.02, 0.142, 0, -0.26), 0x3f77ad], [silinder(0.024, 0.024, 0.035, 0.085, -0.045, 0, 10), 0xe9e4d4]]),
  /** Pegangannya di titik nol, tabungnya ke bawah. */
  pompa: () => rakit([[silinder(0.013, 0.013, 0.24, 0, 0, 0, 8).rotateZ(Math.PI / 2), 0x3a2d24], [silinder(0.007, 0.007, 0.2, 0, -0.1, 0, 8), 0xb9c0c4], [silinder(0.021, 0.021, 0.42, 0, -0.4, 0, 12), 0x3a74b8], [kotak(0.2, 0.014, 0.06, 0, -0.61), 0x4a4f55]]),
  kain: () => rakit([[kotak(0.3, 0.42, 0.03, 0, -0.17).rotateZ(0.08), 0x8d8778], [kotak(0.24, 0.36, 0.05, 0.03, -0.16).rotateZ(-0.1), 0x7f7a6c]]),
  kunci: () => rakit([[new THREE.TorusGeometry(0.014, 0.004, 6, 14).translate(0, 0.012, 0), 0xb8a04a], [kotak(0.006, 0.05, 0.004, 0, -0.026), 0xb8a04a], [kotak(0.014, 0.006, 0.004, 0.006, -0.046), 0xb8a04a], [kotak(0.012, 0.006, 0.004, 0.005, -0.034), 0xb8a04a]]),
  /** Kaleng biskuit tempat uang Mas Yanto. */
  kaleng: () => rakit([[silinder(0.058, 0.058, 0.11, 0, 0.03, 0, 16), 0xc8402f], [silinder(0.059, 0.059, 0.03, 0, 0.04, 0, 16), 0xf2d25a], [silinder(0.061, 0.061, 0.012, 0, 0.09, 0, 16), 0xb9c0c4]]),
  /** Telur ayam kampung, dan beras setengah liter di plastik bening yang diikat. */
  telur: () => rakit([[new THREE.SphereGeometry(0.024, 14, 10).scale(1, 1.28, 1), 0xe6c6a0]]),
  beras: () => rakit([[new THREE.SphereGeometry(0.075, 14, 10).scale(1, 1.05, 0.8).translate(0, -0.1, 0), 0xf2eee2], [new THREE.ConeGeometry(0.035, 0.06, 10).translate(0, -0.005, 0), 0xe4e6e2], [silinder(0.012, 0.012, 0.014, 0, -0.012), 0xc8402f], [new THREE.ConeGeometry(0.028, 0.035, 8).rotateX(Math.PI).translate(0, 0.012, 0), 0xe4e6e2]]),
  gelas: () => bendaHalus('gelas'),
  sprei: () => rakit([[kotak(0.5, 0.62, 0.012, 0, -0.29), 0xe9eef2], [kotak(0.5, 0.05, 0.014, 0, -0.52), 0x7fb0d8], [kotak(0.5, 0.05, 0.014, 0, -0.42), 0x7fb0d8]]),
  kapur: () => rakit([[silinder(0.006, 0.007, 0.055, 0, 0.012, 0, 8), 0xf7f5ee]]),
};
