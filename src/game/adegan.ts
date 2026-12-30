import { BUDI, DESA, MALL, PLACES, TEMPAT, padaJalan } from '../world/layout';
import type { Ucapan } from './misi';

// Cutscene sebagai data: tiap bidikan bergerak dari `dari` ke `ke` sambil melihat ke `lihat`.
export type P3 = [x: number, y: number, z: number];
export interface Bidikan {
  dari: P3; ke?: P3; lihat: P3; lihatKe?: P3;
  /** Lama gerakan kamera (detik). Kalau ada `kata`, bidikan menunggu sampai semuanya dibaca. */
  lama: number; kata?: Ucapan;
}
const d = padaJalan(DESA, DESA.panjang * 0.3), w = TEMPAT.warung, u = PLACES.udin, i = PLACES.ibu, r = PLACES.rumah;
export const ADEGAN: Record<string, Bidikan[]> = {
  pembuka: [
    { dari: [-70, 34, 62], ke: [-52, 22, 44], lihat: [-14, 2, -14], lama: 5 },
    { dari: [d.x - 9, 6, d.z + 11], ke: [d.x - 3, 4.5, d.z + 10], lihat: [w.x, 1.5, w.z], lama: 4 },
    { dari: [u.x + 6, 2.2, u.z + 6], ke: [u.x + 4, 1.8, u.z + 4.5], lihat: [u.x, 1, u.z], lama: 3 },
    // Ibu menghadap pemain, jadi kameranya di sisi pemain
    { dari: [r.x - 1.3, 1.7, r.z + 1.9], ke: [r.x - 0.5, 1.45, r.z + 1.2], lihat: [i.x, 1.2, i.z], lama: 3, kata: [['Ibu', '{TERIAK}! Bangun! Libur kok malah tidur terus!'], ['Ibu', 'Sini sebentar, Ibu mau minta tolong.']] },
    { dari: [BUDI.x + 5, 5, BUDI.z + 13], ke: [PLACES.rumah.x + 2, 2.6, PLACES.rumah.z + 5], lihat: [PLACES.rumah.x, 1.1, PLACES.rumah.z], lama: 2.5 },
  ],
  kota: [
    { dari: [120, 16, 30], ke: [170, 13, 24], lihat: [MALL.x, 6, MALL.z], lama: 5 },
    { dari: [MALL.x - 26, 4, 6], ke: [MALL.x - 12, 3.4, 3], lihat: [MALL.x, 6, MALL.z + MALL.hd], lama: 4 },
  ],
};
