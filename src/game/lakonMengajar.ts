import { PLACES, walkHeight, type P2 } from '../world/layout';
import type { Babak, Isyarat, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Mbah menyerahkan jagung (hari 2, pagi) dan senter (hari 2, sore). Barangnya berpindah tangan, lalu masuk ke tas Farel.
/** Sama dengan tempat Mbah menyambut Farel di hari 1. `a` ke depannya, `b` ke kirinya. */
const MB = { x: PLACES.rumah.x - 0.45, z: LETAK.halaman.z - 0.2, yaw: 0 }, d = (a: number, b: number): P2 => ({ x: MB.x + b, z: MB.z + a }), k = (a: number, y: number, b: number): P3 => { const p = d(a, b); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const FAREL = d(0.62, 0.02);

/** `lalu` = yang terjadi sesudah barangnya di tangan Farel. */
const serahkan = (apa: 'kantongJagung' | 'senter', teks: string, lama: number, lalu: Isyarat[], sesudah: Babak[] = []): Lakon => ({
  farel: { di: FAREL, hadap: MB }, pemeran: { Mbah: MB }, awal: [{ siapa: 'Mbah', lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', lihat: 'Mbah' }],
  babak: [
    { siapa: 'Mbah', teks, lama, jeda: 0.3, kamera: { dari: k(0.35, 1.05, 1.75), ke: k(0.38, 1.05, 1.6), lihat: k(0.3, 0.92, 0), fov: 42, lama, geser: 0.7 },
      isyarat: [{ t: 0.3, siapa: 'Mbah', bawa: apa, klip: 'beri' }, { t: 0.9, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mbah', sisi: 'R' }, mood: 'senang' }, { t: 1.75, siapa: 'Farel', bawa: apa }, { t: 1.75, siapa: 'Mbah', bawa: null }, { t: 2.2, siapa: 'Mbah', klip: null }, ...lalu] },
    ...sesudah,
    { lama: 1.5, kamera: { dari: k(-0.85, 1.5, 0.75), ke: k(-0.7, 1.45, 0.8), lihat: 'Farel', naik: -0.1, fov: 42, lama: 1.6 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'senang', lihat: 'Mbah' }, { t: 0.55, siapa: 'Farel', bawa: null }, { t: 1.2, siapa: 'Farel', klip: null, lihat: null }] },
  ],
});
/** Ayamnya di seberang gang, di depan Mbah. */
const tunjukAyam: Isyarat[] = [{ t: 3.1, siapa: 'Mbah', klip: 'tunjuk' }, { t: 3.4, siapa: 'Farel', lihat: [PLACES.ayam.x, 0.6, PLACES.ayam.z] }];
export const KATA_MENGAJAR = {
  jagung: 'Nih, jagungnya. Masukin tas dulu, terus kasih ke ayam di seberang gang.',
  jagungLagi: 'Lho, habis? Ya sudah, ini lagi. Yang ini buat ayamnya, ya.',
  senter: 'Ini senter buat kamu, Le. Kalau kemalaman, dinyalakan.',
} as const;
export const MENGAJAR: Record<string, Lakon> = {
  kasihJagung: serahkan('kantongJagung', KATA_MENGAJAR.jagung, 5.2, tunjukAyam),
  jagungLagi: serahkan('kantongJagung', KATA_MENGAJAR.jagungLagi, 4.6, []),
  kasihSenter: serahkan('senter', KATA_MENGAJAR.senter, 4.6, [{ t: 2.6, siapa: 'Farel', lihat: 'Mbah' }]),
};
