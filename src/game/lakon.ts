import { WARGA } from '../actors/warga';
import { PLACES, walkHeight, type P2 } from '../world/layout';
import type { Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Cutscene yang mengalir sendiri. Diputar oleh Sutradara.
const L = PLACES.lapangan, di = (dx: number, dz: number): P2 => ({ x: L.x + dx, z: L.z + dz }), t3 = (dx: number, y: number, dz: number): P3 => [L.x + dx, walkHeight(L.x + dx, L.z + dz) + y, L.z + dz];
const bola = LETAK.mainBola, F = di(0, 0.5);
const JATUH = di(0.95, -1.35), AMBIL = di(0.78, -1.64), KAKI = di(-0.12, 0.16), MAJU = di(0.42, -1.5);
const ANAK = ['Dafa', 'Anak bola', 'Anak kecil'], SEMUA = [...ANAK, 'Rizky', 'Nabila'];

export const LAKON: Record<string, Lakon> = {
  sandalTerbang: {
    farel: { di: F, hadap: bola.Rangga }, sandal: true, pemeran: bola,
    tamu: { 'Anak bola': { look: WARGA.anakBola, di: di(2.95, -1.7), yaw: -1.2 }, 'Anak kecil': { look: WARGA.anakKecil, di: di(1.15, -3.1), yaw: -0.35 } },
    awal: [
      { siapa: [...SEMUA, 'Rangga'], lihat: 'sandal', mood: 'kaget' }, { siapa: 'Rangga', klip: 'lipatTangan', mood: 'biasa' }, { siapa: 'Farel', lihat: 'sandal', mood: 'kaget', klip: 'engklek' },
    ],
    babak: [
      // sandalnya turun dari langit, menyambung dari tendangan
      { lama: 1.75, kamera: { dari: t3(1.35, 0.3, 0.35), ke: t3(1.25, 0.24, 0.1), lihat: 'sandal', fov: 46, fovKe: 40, lama: 1.8 }, benda: [[0, (b) => b.lempar(JATUH, 0.95, t3(0.55, 4.1, 0))]],
        isyarat: [{ t: 0.95, siapa: ['Dafa', 'Anak kecil'], klip: 'kaget' }] },
      { siapa: 'Farel', teks: 'Aduh... sandalku!', jeda: 0.1, kamera: { dari: t3(-0.75, 0.6, -1.75), ke: t3(-0.6, 0.72, -1.45), lihat: 'Farel', naik: -0.28, fov: 36, lama: 2.4 },
        isyarat: [{ siapa: 'Farel', mood: 'malu' }, { siapa: SEMUA, lihat: 'Farel' }] },
      { siapa: 'Dafa', teks: 'Sandalnya terbang! Anak kota nendangnya pakai sandal!', jeda: -0.15, kamera: { dari: t3(0.75, 0.75, 0.15), ke: t3(1.0, 0.8, -0.2), lihat: 'Dafa', naik: -0.28, fov: 34, fovKe: 31, lama: 5 },
        isyarat: [{ siapa: 'Dafa', mood: 'senang', klip: 'tunjuk' }, { t: 0.5, siapa: ['Anak bola', 'Anak kecil'], mood: 'senang', klip: 'tertawa' }, { t: 2, siapa: 'Dafa', lihat: 'Anak bola' }, { t: 2.1, siapa: 'Dafa', klip: 'tiruTendang' }, { t: 3.6, siapa: 'Dafa', klip: 'tertawa', lihat: 'Farel' }, { t: 1, siapa: 'Farel', klip: 'tunduk', lihat: null }] },
      { siapa: 'Anak-anak', teks: 'Anak kota! Anak kota!', mulut: ANAK, jeda: -0.2, kamera: { dari: t3(0.85, 1.35, 2.15), ke: t3(0.78, 1.28, 1.8), lihat: t3(0.75, 0.68, -2.2), fov: 42, lama: 3.6 },
        isyarat: [{ siapa: ANAK, klip: 'sorak', lihat: 'Farel' }, { siapa: 'Rangga', lihat: 'Dafa', mood: 'kesal' }, { t: 1.9, siapa: 'Farel', klip: 'garuk' }] },
      { siapa: 'Rizky', teks: 'Kasihan... tapi nanti kita ikut kena.', kamera: { dari: t3(-0.55, 1.0, 0.1), ke: t3(-0.95, 0.95, -0.3), lihat: t3(-2.28, 0.84, -1.62), fov: 33, fovKe: 31, lama: 6.5 },
        isyarat: [{ siapa: 'Rizky', mood: 'sedih', lihat: 'Farel' }, { t: 0.9, siapa: 'Rizky', lihat: 'Nabila', klip: 'bisik' }, { siapa: 'Nabila', mood: 'biasa', klip: 'lipatTangan', lihat: 'Farel' }] },
      { siapa: 'Nabila', teks: 'Udah, diam aja. Nanti kita dibales.', isyarat: [{ siapa: 'Nabila', lihat: 'Rizky', mood: 'kesal', klip: 'geleng' }, { t: 1.2, siapa: 'Rizky', klip: 'tunduk' }, { t: 1.7, siapa: 'Nabila', lihat: 'Dafa' }] },
      // sandal Rangga beda warna: kakinya melangkah maju lebih dulu, baru wajahnya
      { lama: 1.7, kamera: { dari: t3(0.12, 0.18, -0.6), ke: t3(0.22, 0.24, -0.3), lihat: t3(0.3, 0.14, -2.1), lihatKe: t3(0.46, 0.18, -1.55), fov: 30, lama: 1.8 },
        isyarat: [{ siapa: 'Rangga', klip: null, ke: MAJU, laju: 1.05 }, { siapa: [...ANAK, 'Rizky', 'Nabila', 'Farel'], lihat: 'Rangga' }] },
      { siapa: 'Rangga', teks: 'Yang ketawa lagi, lawan aku. Dia bareng aku.', jeda: 0.5, kamera: { dari: t3(1.75, 0.92, -0.3), ke: t3(1.6, 1.0, -0.5), lihat: 'Rangga', naik: -0.13, fov: 34, fovKe: 31, geser: 0.8, lama: 3.6 },
        isyarat: [{ siapa: 'Rangga', hadap: di(1.9, -2), lihat: 'Dafa', klip: 'pinggang' }, { t: 0.5, siapa: ANAK, klip: null }, { t: 1.75, siapa: 'Rangga', klip: 'tunjukBelakang' }, { t: 2.6, siapa: 'Rangga', klip: 'pinggang' }] },
      { lama: 1.35, kamera: { dari: t3(0.95, 1.05, 0.1), ke: t3(1.1, 1.02, -0.05), lihat: t3(2.15, 0.84, -2.2), fov: 38, lama: 1.6 },
        isyarat: [{ siapa: ANAK, mood: 'kaget', klip: 'kecut' }, { t: 0.12, siapa: 'Dafa', ke: di(2.2, -2.55), laju: 0.9, mundur: true }, { t: 0.2, siapa: 'Anak bola', ke: di(3.2, -1.85), laju: 0.8, mundur: true }, { t: 0.85, siapa: ANAK, mood: 'malu', klip: 'tunduk', lihat: null }, { t: 0.2, siapa: 'Rangga', klip: null, ke: AMBIL, laju: 1.2 }] },
      // memungut sandal
      { lama: 1.9, kamera: { dari: t3(-0.95, 0.62, 0.05), ke: t3(-0.75, 0.75, 0), lihat: 'Rangga', naik: -0.26, fov: 38, lama: 2 },
        isyarat: [{ siapa: 'Rangga', hadap: JATUH, lihat: 'sandal', klip: 'pungut', mood: 'biasa' }, { t: 0.25, siapa: 'Rangga', tangan: 'raih' }, { t: 0.85, siapa: 'Rangga', tangan: 'pegang' }, { t: 1.05, siapa: 'Rangga', klip: null, hadap: F }, { t: 1.4, siapa: 'Rangga', lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', klip: null, lihat: 'Rangga', mood: 'biasa' }] },
      { siapa: 'Rangga', teks: 'Tendanganmu jelek. Tapi sandalmu jago terbang.', jeda: 0.1, kamera: { dari: t3(0.72, 1.22, 1.8), ke: t3(0.64, 1.16, 1.5), lihat: 'Rangga', naik: -0.2, fov: 32, fovKe: 30, lama: 4 },
        isyarat: [{ siapa: 'Rangga', lihat: 'Farel' }, { t: 1.5, siapa: 'Rangga', klip: 'lempar' }], benda: [[1.98, (b) => b.lempar(KAKI, 0.55)]] },
      { lama: 1.8, kamera: { dari: t3(-0.95, 0.34, -0.8), ke: t3(-0.85, 0.5, -0.95), lihat: t3(-0.05, 0.12, 0.35), lihatKe: 'Farel', naik: -0.15, fov: 38, lama: 1.5 },
        isyarat: [{ siapa: 'Farel', lihat: 'sandal' }, { t: 0.25, siapa: 'Farel', klip: 'pakaiSandal' }, { t: 1, siapa: 'Farel', lihat: 'Rangga', mood: 'senang' }], benda: [[0.62, (b) => b.pakai()]] },
      { siapa: 'Farel', teks: 'Makasih, ya. Namaku Farel.', jeda: 0.15, kamera: { dari: t3(0.8, 1.05, -1.3), ke: t3(0.66, 1.05, -1.05), lihat: 'Farel', naik: -0.14, fov: 32, fovKe: 30, lama: 3 },
        isyarat: [{ siapa: 'Farel', klip: 'angguk' }, { t: 1, siapa: 'Farel', klip: 'tunjukDada' }] },
      { siapa: 'Rangga', teks: 'Aku Rangga. Kalau ada yang ganggu, bilang aja namaku.', jeda: 0.7, kamera: { dari: t3(0.66, 1.18, 1.6), ke: t3(0.95, 1.35, 2.3), lihat: 'Rangga', naik: -0.2, fov: 31, fovKe: 40, lama: 4.4 },
        isyarat: [{ siapa: 'Rangga', klip: 'tunjukDada', lihat: 'Farel' }, { t: 1.6, siapa: 'Rangga', klip: 'bicaraC' }, { t: 2.3, siapa: 'Farel', klip: 'angguk' }, { t: 0.6, siapa: SEMUA, lihat: 'Rangga' }] },
    ],
  },
};
