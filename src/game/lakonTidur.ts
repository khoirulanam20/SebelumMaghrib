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
    { lama: 2, acara: [[0, 'tidur'], [0, 'selimuti']], kamera: { dari: k3(-1.3, 1.95, -0.1), ke: k3(-1.36, 1.8, -0.4), lihat: k3(-2.7, 0.85, -2.1), fov: 50, lama: 4.4 }, isyarat: [{ siapa: 'Mbah', ke: k2(-2.12, -1.78), laju: 1.25, hadap: k2(-3, -1.95), lihat: 'Farel', mood: 'senang' }] },
    { lama: 2.2, isyarat: [{ siapa: 'Mbah', hadap: k2(-3, -1.95), klip: 'merendah', raih: tepi(-2.72), raihKiri: tepi(-2.5) }, { t: 1.8, siapa: 'Mbah', raihKiri: null }] },
    { lama: 1.5, kamera: { dari: k3(-1.55, 1.6, -1.05), ke: k3(-1.62, 1.55, -1.15), lihat: k3(-2.6, 0.95, -2.15), fov: 42, lama: 1.8 }, isyarat: [{ siapa: 'Mbah', raih: dada }, { t: 1.2, siapa: 'Mbah', raih: null, klip: null }] },
  ],
};
