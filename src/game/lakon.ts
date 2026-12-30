import { WARGA } from '../actors/warga';
import { PLACES, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import type { Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Cutscene yang mengalir sendiri. Diputar oleh Sutradara.
const L = PLACES.lapangan, di = (dx: number, dz: number): P2 => ({ x: L.x + dx, z: L.z + dz }), t3 = (dx: number, y: number, dz: number): P3 => [L.x + dx, walkHeight(L.x + dx, L.z + dz) + y, L.z + dz];
const bola = LETAK.mainBola, F = di(0, 0.5);
const JATUH = di(0.95, -1.35), AMBIL = di(0.78, -1.64), KAKI = di(-0.12, 0.16), MAJU = di(0.42, -1.5);
const ANAK = ['Dafa', 'Anak bola', 'Anak kecil'], SEMUA = [...ANAK, 'Rizky', 'Nabila'];

// markas: u ke kanan, v ke depan, dihitung dari tengah pos ronda
const M = TEMPAT.markas, dm = (u: number, v: number) => diTapak(M, u, v), m3 = (u: number, y: number, v: number): P3 => { const p = dm(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TAMU = dm(-0.05, 4.05), RADIO = m3(-1.05, 0.78, 0.45);
// depan rumah: a ke arah rumah, b ke samping kanannya Rangga
const P = PLACES.panggil, arah = Math.atan2(PLACES.rumah.x - P.x, PLACES.rumah.z - P.z), dp = (a: number, b: number): P2 => ({ x: P.x + Math.sin(arah) * a - Math.cos(arah) * b, z: P.z + Math.cos(arah) * a + Math.sin(arah) * b }), p3 = (a: number, y: number, b: number): P3 => { const p = dp(a, b); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const BARAT = { x: P.x - 9, z: P.z - 0.1 };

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

  dipanggil: {
    farel: { hadap: P }, pemeran: { Rangga: LETAK.depanRumah }, tinggal: ['Rangga'], awal: [{ siapa: 'Rangga', klip: 'lipatTangan', lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Rangga' }],
    babak: [
      { siapa: 'Rangga', teks: 'Woi, Rel! Sini!', lama: 2.3, jeda: 0.2, kamera: { dari: p3(2.5, 1.0, 0.95), ke: p3(2.1, 1.02, 0.8), lihat: 'Rangga', naik: -0.16, fov: 36, lama: 2.6 },
        isyarat: [{ t: 0.15, siapa: 'Rangga', klip: 'lambai', mood: 'senang' }] },
      // menunjuk ke barat, lalu berjalan lebih dulu
      { lama: 2.7, kamera: { dari: [P.x + 1.7, walkHeight(P.x, P.z) + 1.3, P.z - 1.75], ke: [P.x + 1.5, walkHeight(P.x, P.z) + 1.3, P.z - 1.3], lihat: [P.x - 3.2, walkHeight(P.x, P.z) + 0.72, P.z + 0.35], fov: 42, lama: 2.8 },
        isyarat: [{ siapa: 'Rangga', hadap: BARAT, lihat: null }, { t: 0.2, siapa: 'Rangga', klip: 'tunjuk' }, { t: 1.2, siapa: 'Rangga', lihat: 'Farel' }, { t: 1.75, siapa: 'Rangga', klip: null, lihat: null, ke: { x: P.x - 3, z: P.z - 0.1 }, laju: 1.7 }, { t: 1.6, siapa: 'Farel', hadap: BARAT, lihat: 'Rangga' }] },
    ],
  },
  tantangan: {
    farel: { di: TAMU, hadap: dm(0.2, 2) }, pemeran: LETAK.markas, radio: true,
    awal: [{ siapa: ['Rangga', 'Dafa'], lihat: 'Farel' }, { siapa: 'Farel', lihat: RADIO }, { siapa: 'Dafa', bawa: 'petasan' }],
    babak: [
      { lama: 2.9, kamera: { dari: m3(4.9, 1.9, 5.3), ke: m3(4.2, 1.7, 5.0), lihat: m3(-0.2, 1.15, 1.7), fov: 47, lama: 3.2 }, isyarat: [{ t: 1.4, siapa: 'Rangga', hadap: TAMU, mood: 'senang' }] },
      { siapa: 'Rangga', teks: 'Selamat datang di markas. Nggak semua orang boleh masuk sini.', kamera: { dari: m3(-1.35, 1.12, 4.75), ke: m3(-1.15, 1.08, 4.35), lihat: 'Rangga', naik: -0.14, fov: 37, fovKe: 34, lama: 4.5 },
        isyarat: [{ siapa: 'Rangga', klip: 'rentang', hadap: TAMU }, { t: 2.5, siapa: 'Rangga', klip: 'lipatTangan' }, { siapa: 'Farel', lihat: 'Rangga' }] },
      { siapa: 'Farel', teks: 'Kalian punya radio juga?', jeda: 0.1, kamera: { dari: m3(-0.75, 1.0, 2.5), ke: m3(-0.72, 1.0, 2.58), lihat: 'Farel', naik: -0.07, fov: 38, lama: 3 },
        isyarat: [{ siapa: 'Farel', lihat: RADIO, mood: 'senang' }, { t: 0.4, siapa: 'Farel', klip: 'tunjuk' }, { siapa: 'Dafa', lihat: 'Farel' }] },
      { lama: 1.3, kamera: { dari: m3(-0.45, 1.12, 1.75), ke: m3(-0.55, 1.08, 1.6), lihat: RADIO, fov: 34, lama: 1.5 }, isyarat: [{ siapa: 'Farel', klip: null }] },
      { siapa: 'Dafa', teks: 'Ini petasan buatanku. Jangan disentuh. Jangan dilihat lama-lama juga.', kamera: { dari: m3(0.75, 1.1, 3.0), ke: m3(0.6, 1.06, 2.98), lihat: m3(-0.95, 0.82, 2.7), fov: 40, lama: 5 },
        isyarat: [{ siapa: 'Dafa', hadap: TAMU, klip: 'pamer', mood: 'senang' }, { siapa: 'Farel', lihat: 'Dafa', hadap: dm(-1.1, 2.3) }, { t: 1.5, siapa: 'Farel', ke: dm(-0.62, 3.4), laju: 0.9 }, { t: 2, siapa: 'Dafa', klip: 'lindungi', mood: 'kesal' }, { t: 3, siapa: 'Farel', ke: TAMU, laju: 0.8 }] },
      // Rangga merendahkan suaranya
      { siapa: 'Rangga', teks: 'Syaratnya gampang. Ambil permen dari warung Mbahmu. Segenggam aja.', jeda: 0.5, kamera: { dari: m3(-0.78, 1.05, 4.0), ke: m3(-0.6, 1.02, 3.72), lihat: 'Rangga', naik: -0.1, fov: 33, fovKe: 30, lama: 5.5 },
        isyarat: [{ siapa: 'Rangga', klip: 'rahasia', mood: 'biasa', lihat: 'Farel' }, { siapa: 'Farel', hadap: dm(0.5, 2.1), lihat: 'Rangga', mood: 'biasa' }, { t: 1.6, siapa: 'Rangga', lihat: 'Dafa' }, { t: 2.3, siapa: 'Rangga', lihat: 'Farel' }, { siapa: 'Dafa', klip: null, lihat: 'Rangga', mood: 'senang' }] },
      { siapa: 'Farel', teks: 'Ambil permen? Dari warung Mbah?', jeda: 0.6, kamera: { dari: m3(0.95, 1.0, 2.6), ke: m3(0.85, 1.0, 2.72), lihat: 'Farel', naik: -0.08, fov: 34, lama: 3 },
        isyarat: [{ siapa: 'Farel', mood: 'kaget' }, { t: 1.8, siapa: 'Farel', mood: 'malu' }, { siapa: 'Rangga', klip: 'lipatTangan' }] },
      { pilih: true, kamera: { dari: m3(-0.3, 1.6, -0.25), ke: m3(-0.27, 1.52, 0.1), lihat: m3(-0.15, 0.85, 3.7), fov: 36, lama: 9 },
        isyarat: [{ siapa: ['Rangga', 'Dafa'], lihat: 'Farel' }, { t: 0.8, siapa: 'Farel', lihat: 'Dafa' }, { t: 2.4, siapa: 'Farel', lihat: null, klip: 'tunduk' }, { t: 4.5, siapa: 'Farel', lihat: 'Rangga', klip: null }], tunggu: [{ siapa: 'Dafa', klip: 'garuk', lihat: 'Rangga' }, { siapa: 'Rangga', klip: 'pinggang' }] },
    ],
    cabang: {
      terima: [
        { lama: 1.5, kamera: { dari: m3(0.95, 1.0, 2.6), ke: m3(0.88, 1.0, 2.7), lihat: 'Farel', naik: -0.08, fov: 34, lama: 2 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'malu', lihat: 'Rangga' }] },
        { lama: 1.6, kamera: { dari: m3(0.25, 1.0, 3.3), ke: m3(0.15, 1.0, 3.22), lihat: 'Dafa', naik: -0.12, fov: 34, lama: 1.8 }, isyarat: [{ siapa: 'Dafa', bawa: null, klip: 'siul', mood: 'senang', lihat: 'Farel' }, { t: 0.35, siapa: 'Dafa', bunyi: 'siul' }] },
        { lama: 3, kamera: { dari: m3(1.75, 1.12, 4.75), ke: m3(1.6, 1.1, 4.65), lihat: m3(0.08, 0.84, 3.8), fov: 34, lama: 3 },
          isyarat: [{ siapa: 'Rangga', klip: null, mood: 'senang', ke: dm(0.22, 3.65), laju: 1.5 }, { t: 1, siapa: 'Rangga', hadap: TAMU, klip: 'tepuk', tepuk: 'Farel' }, { t: 2.4, siapa: 'Rangga', klip: null, tepuk: null }, { t: 1.3, siapa: 'Farel', mood: 'senang' }] },
      ],
      tolak: [
        { siapa: 'Farel', teks: 'Nggak. Itu warung Mbahku.', jeda: 0.35, kamera: { dari: m3(0.95, 1.0, 2.6), ke: m3(0.85, 1.0, 2.72), lihat: 'Farel', naik: -0.04, fov: 34, fovKe: 33, lama: 2.6 }, isyarat: [{ siapa: 'Farel', klip: 'geleng', mood: 'kesal', lihat: 'Rangga' }, { t: 0.5, siapa: 'Rangga', mood: 'kaget', klip: null }] },
        { siapa: 'Dafa', teks: 'Cieee, cucu kesayangan Mbah!', kamera: { dari: m3(0.25, 1.0, 3.3), ke: m3(0.15, 0.98, 3.22), lihat: 'Dafa', naik: -0.14, fov: 34, lama: 2.8 }, isyarat: [{ siapa: 'Dafa', bawa: null, mood: 'senang', klip: 'tunjuk', lihat: 'Farel' }, { t: 1.3, siapa: 'Dafa', klip: 'tertawa' }] },
        // ditatap lama
        { siapa: 'Rangga', teks: 'Hm. Baru kamu yang berani nolak.', jeda: 1.1, kamera: { dari: m3(-0.78, 1.05, 3.9), ke: m3(-0.55, 1.02, 3.6), lihat: 'Rangga', naik: -0.08, fov: 32, fovKe: 30, lama: 5 }, isyarat: [{ siapa: 'Rangga', mood: 'kaget', lihat: 'Farel' }, { t: 1.2, siapa: 'Dafa', klip: null, mood: 'biasa', lihat: 'Rangga' }, { t: 2, siapa: 'Rangga', mood: 'biasa' }] },
        { siapa: 'Rangga', teks: 'Ya udah, kamu tamu. Tapi tamu nggak boleh megang radio.', jeda: 0.6, kamera: { dari: m3(1.9, 1.25, 4.7), ke: m3(2.7, 1.5, 5.2), lihat: m3(-0.15, 0.85, 2.9), fov: 40, lama: 4.6 }, isyarat: [{ siapa: 'Rangga', klip: 'angkatBahu' }, { t: 1.8, siapa: 'Rangga', klip: 'tunjukBelakang' }, { siapa: 'Farel', mood: 'biasa' }, { t: 2.2, siapa: 'Farel', lihat: RADIO }] },
      ],
    },
  },
};
