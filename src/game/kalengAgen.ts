import { TEMPAT, diTapak } from '../world/layout';
import type { Isyarat, P3 } from './sutradara';

// Kaleng titipan agen warung. Mbah menyimpannya di bawah meja, dan setiap uang yang kembali masuk ke situ.
const W = TEMPAT.warung, w3 = (u: number, y: number, v: number): P3 => { const p = diTapak(W, u, v); return [p.x, y, p.z]; };
const halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** Lama dari tangan turun ke bawah meja sampai kalengnya disimpan lagi (detik). */
export const LAMA_KALENG = 3.3;
const BAWAH: P3 = w3(0.86, 0.72, 0.5), ATAS: P3 = w3(0.8, 1.27, 0.84), antara = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Mulut kalengnya, dilihat dari tangan yang memegangnya. */
const MULUT: P3 = w3(0.7, 1.45, 0.84);
/** Tangan kiri Mbah mengambil kalengnya dari bawah meja, uang yang sudah di tangan kanannya masuk, lalu kalengnya disimpan lagi. `t` = detik mulai. */
export const masukKaleng = (t: number): Isyarat[] => [
  { t, siapa: 'Mbah', klip: null, lihat: ATAS, raihKiri: () => BAWAH },
  { t: t + 0.55, siapa: 'Mbah', bawaKiri: 'kaleng', raihKiri: (q) => antara(BAWAH, ATAS, halus(q / 0.55)) },
  { t: t + 1.1, siapa: 'Mbah', raih: () => MULUT },
  { t: t + 1.75, siapa: 'Mbah', bawa: null, bunyi: 'coin' },
  { t: t + 2.15, siapa: 'Mbah', raih: null },
  { t: t + 2.35, siapa: 'Mbah', raihKiri: (q) => antara(ATAS, BAWAH, halus(q / 0.55)) },
  { t: t + 2.95, siapa: 'Mbah', bawaKiri: null, raihKiri: null },
];
