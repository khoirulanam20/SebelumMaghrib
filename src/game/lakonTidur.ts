import { BUDI, diTapak } from '../world/layout';
import { KASUR_ATAS } from './lakonHari2';
import type { Lakon, P3 } from './sutradara';

// Farel tidur lebih dulu, dan Mbah menyelimutinya sebelum masuk ke kamarnya sendiri. Tanpa kalimat.
const k2 = (u: number, v: number) => diTapak(BUDI, u, v), k3 = (u: number, y: number, v: number): P3 => { const p = k2(u, v); return [p.x, y, p.z]; }, halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** Tepi selimut yang ditarik Mbah, dari kaki sampai dada. Seirama dengan `Kamar.selimuti`. */
const tepi = (u: number) => (t: number): P3 => k3(u, KASUR_ATAS + 0.3, -1.8 - 0.55 * halus((t - 0.4) / 1.3)), dada = (t: number): P3 => k3(-2.72, KASUR_ATAS + 0.33 + 0.05 * Math.max(0, Math.sin(t * 4.2)), -2.2);
export const MENYELIMUTI: Lakon = {
  farel: { hadap: k2(0, 0), diam: true }, langsung: true, pemeran: { Mbah: { ...k2(-1.75, 0.35), yaw: BUDI.rot + Math.PI } }, awal: [{ siapa: 'Farel', merem: true }],
  babak: [
    { lama: 2, acara: [[0, 'tidur'], [0, 'selimuti']], kamera: { dari: k3(-1.5, 1.75, -2.85), ke: k3(-1.62, 1.68, -2.82), lihat: k3(-2.4, 0.98, -1.75), fov: 58, lama: 4.4 }, isyarat: [{ siapa: 'Mbah', ke: k2(-2.12, -1.78), laju: 1.25, hadap: k2(-3, -1.95), lihat: 'Farel', mood: 'senang' }] },
    { lama: 2.2, isyarat: [{ siapa: 'Mbah', hadap: k2(-3, -1.95), klip: 'merendah', raih: tepi(-2.72), raihKiri: tepi(-2.5) }, { t: 1.8, siapa: 'Mbah', raihKiri: null }] },
    { lama: 2.5, acara: [[1.5, 'pulas']], kamera: { dari: k3(-1.72, 1.6, -2.86), ke: k3(-1.8, 1.55, -2.84), lihat: k3(-2.55, 0.98, -2.05), fov: 50, lama: 1.8 }, isyarat: [{ siapa: 'Mbah', raih: dada }, { t: 2.45, siapa: 'Mbah', raih: null, klip: null }] },
  ],
};

/** Tempat Mbah berdiri di dekat kasur, di depan pintu, dan sesudah keluar ke teras. */
const DI_KAMAR = k2(-1.85, 0.2), DI_PINTU = k2(0, 0.85); export const KELUAR_PINTU = k2(0, 2.6);
/** Pagi yang Mbah berangkat duluan: ia menengok Farel, pamit, lalu benar-benar keluar. */
export const pamitPagi = (teks: string): Lakon => ({
  farel: { hadap: k2(0, 0), diam: true }, langsung: true, tinggal: ['Mbah'], pemeran: { Mbah: { ...k2(-0.5, 0.68), yaw: BUDI.rot - Math.PI / 2 } }, awal: [{ siapa: 'Farel', merem: true }],
  babak: [
    { lama: 2.3, acara: [[0, 'tidur'], [1, 'selimut']], kamera: { dari: k3(-1.3, 1.75, -2.75), ke: k3(-1.36, 1.7, -2.7), lihat: k3(-2.25, 0.95, -0.7), fov: 62, lama: 3 }, isyarat: [{ siapa: 'Mbah', ke: DI_KAMAR, laju: 0.95, hadap: k2(-2.7, -2.3) }] },
    { siapa: 'Mbah', teks, jeda: 0.3, acara: [[0.3, 'dudukDiKasur']], kamera: { dari: k3(-1.75, 1.42, -1.55), ke: k3(-1.72, 1.4, -1.45), lihat: 'Mbah', naik: -0.1, fov: 40, lama: 4 }, isyarat: [{ siapa: 'Mbah', lihat: 'Farel', mood: 'senang' }, { t: 0.8, siapa: 'Farel', merem: false, lihat: 'Mbah' }] },
    { lama: 1.95, kamera: { dari: k3(-2.75, 1.7, -1.1), ke: k3(-2.7, 1.68, -1.0), lihat: k3(-0.9, 1, 0.6), fov: 52, lama: 2.4 }, isyarat: [{ siapa: 'Mbah', ke: DI_PINTU, laju: 1.15, hadap: KELUAR_PINTU, lihat: null }] },
    { lama: 3.15, acara: [[0.15, 'turunKasur']], kamera: { dari: k3(-1.62, 1.72, 0.62), ke: k3(-1.75, 1.8, 0.8), lihat: k3(-2.15, 0.95, -1.95), fov: 46, lama: 3.4 }, isyarat: [{ siapa: 'Mbah', ke: KELUAR_PINTU, laju: 1.2 }, { siapa: 'Farel', klip: null, lihat: null }, { t: 1.2, siapa: 'Farel', klip: 'pungut' }, { t: 1.95, siapa: 'Farel', klip: null }] },
    { lama: 0.1, acara: [[0, 'bangun']] },
  ],
});
