import { LAMA_KALENG, masukKaleng } from './kalengAgen';
import { PLACES, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { MOGOK, SPREI, kejaran } from './pelarianAturan';
import type { Babak, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Hari 5, adegan G sampai J: motor ditinggal, cuma jemuran, empat ribu, dan setor ke Mbah. Motor, sprei, dan kalengnya digerakkan pelarian.ts lewat `acara`.
const t3 = (x: number, y: number, z: number): P3 => [x, walkHeight(x, z) + y, z];

// ---------- G. pos ronda ----------
const DATANG = diTapak(TEMPAT.pos, 1.3, 4.5), TANGKI: P3 = [MOGOK.x + Math.sin(MOGOK.yaw) * 0.22, 0.86, MOGOK.z + Math.cos(MOGOK.yaw) * 0.22], GANG: P2 = { x: -42, z: -4 };
/** Jarak titik ke garis dari `a` ke `b`. */
const keGaris = (q: P2, a: P2, b: P2) => { const x = b.x - a.x, z = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * x + (q.z - a.z) * z) / (x * x + z * z || 1))); return Math.hypot(a.x + x * t - q.x, a.z + z * t - q.z); };
/** Farel berhenti di mana saja, jadi kameranya memilih sisi yang tidak tertutup Farel dan sepedanya. */
const kameraMotor = () => {
  const f = kejaran.farel ?? DATANG, b = kejaran.sepeda, halang = (k: P2) => Math.min(keGaris(f, k, MOGOK), ...(b ? [-0.7, 0, 0.7].map((m) => keGaris({ x: b.x + Math.sin(b.yaw) * m, z: b.z + Math.cos(b.yaw) * m }, k, MOGOK)) : []));
  return halang({ x: -26.55, z: 1.3 }) >= halang({ x: -26.5, z: -1.15 }) ? 1.3 : -1.15;
};
const goyang = (t: number): P3 => [TANGKI[0] + Math.sin(t * 13) * 0.035, TANGKI[1], TANGKI[2] + Math.sin(t * 13) * 0.02];
/** Motornya mati, ditaruh begitu saja, lalu orangnya lari ke gang kecil. */
const tinggal = (): Babak[] => { const z = kameraMotor(); return [
  { siapa: 'Mas Yanto', teks: 'Yah... bensinnya habis.', jeda: 0.25, lama: 2.2, acara: [[0, 'yantoMogok']], kamera: { dari: t3(-26.55, 1.15, z), ke: t3(-26.75, 1.15, z - Math.sign(z) * 0.1), lihat: 'Mas Yanto', naik: -0.12, fov: 38, lama: 2.8 },
    isyarat: [{ siapa: 'Mas Yanto', mood: 'sedih', lihat: TANGKI, raih: goyang }, { siapa: 'Farel', lihat: 'Mas Yanto' }, { t: 1.6, siapa: 'Mas Yanto', raih: null, lihat: 'Farel', mood: 'kaget' }] },
  { siapa: 'Mas Yanto', teks: 'Titip motorku, Rel! Besok aja, ya!', jeda: 0, lama: 2.2, acara: [[0.1, 'yantoTurun']], kamera: { dari: t3(-26.2, 1.5, z * 1.9), ke: t3(-26.4, 1.5, z * 1.8), lihat: 'Mas Yanto', naik: -0.3, fov: 46, lama: 2.6 }, isyarat: [{ siapa: 'Mas Yanto', klip: null, raih: null }, { t: 1.1, siapa: 'Mas Yanto', klip: 'rentang' }] },
  // punggungnya berbelok masuk ke gang kecil
  { siapa: 'Farel', teks: 'Lho, Mas! Jangan lari!', jeda: 0.6, lama: 3, acara: [[0, 'yantoHilang']], kamera: { dari: t3(-29.2, 1.65, 1.45), ke: t3(-29.4, 1.62, 1.35), lihat: 'Mas Yanto', naik: -0.35, fov: 42, fovKe: 34, lama: 3.2 }, isyarat: [{ siapa: 'Mas Yanto', klip: null, mood: 'biasa', lihat: null }, { siapa: 'Farel', mood: 'kesal', lihat: 'Mas Yanto', hadap: GANG }, { t: 0.7, siapa: 'Farel', klip: 'tunjuk' }] },
]; };
const motorDitinggal: Lakon = {
  get farel() { return { di: kejaran.farel ?? DATANG, hadap: MOGOK }; }, get babak() { return tinggal(); },
  sepi: true, tinggal: ['Mas Yanto'], pemeran: { 'Mas Yanto': LETAK.yantoPos },
};

// ---------- H. jemuran Warga 16 ----------
const J = PLACES.jemuran, S = LETAK.yantoJemuran, DI_KAIN: P2 = { x: -32.1, z: -21.1 };
const cumaJemuran: Lakon = {
  farel: { di: { x: -31.6, z: -21.9 }, hadap: SPREI }, tinggal: ['Mas Yanto'], pemeran: { 'Mas Yanto': S }, awal: [{ siapa: 'Mas Yanto', klip: 'jinjit', mood: 'kaget' }],
  babak: [
    { siapa: 'Farel', teks: 'Mas Yanto! Aku lihat kakinya, lho!', jeda: 0.2, kamera: { dari: [-33.7, 0.2, -21.5], ke: [-33.5, 0.22, -21.2], lihat: [S.x, 0.42, S.z], fov: 42, lama: 3.4 }, isyarat: [{ t: 0.3, siapa: 'Farel', ke: DI_KAIN, laju: 1, hadap: SPREI, lihat: [S.x, 0.2, S.z] }, { t: 1.3, siapa: 'Farel', klip: 'telunjuk' }] },
    { siapa: 'Mas Yanto', teks: 'Nggak ada orang di sini. Cuma jemuran.', jeda: 0.3, kamera: { dari: [-31.2, 1.25, -22.6], ke: [-31.3, 1.2, -22.3], lihat: [-32.55, 0.85, -19.8], fov: 42, lama: 3.8 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'engklek' }, { siapa: 'Farel', klip: 'pinggang', lihat: [SPREI.x, 1.1, SPREI.z], mood: 'senang' }] },
    { lama: 2.2, acara: [[0.35, 'spreiJatuh']], kamera: { dari: [-35.4, 1.45, -21.5], ke: [-35.1, 1.42, -21.4], lihat: [-32.35, 0.95, -20], fov: 40, lama: 2.4 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'tunduk' }, { t: 0.4, siapa: 'Farel', klip: 'kaget' }, { t: 0.9, siapa: 'Farel', klip: 'tertawa', mood: 'senang' }] },
    { siapa: 'Mas Yanto', teks: 'Uangnya di kaleng, di bawah bangku pangkalan. Ayo, ke sana.', jeda: 0.1, acara: [[1.6, 'spreiLepas']], kamera: { dari: [-34.12, 1.28, -21.6], ke: [-34.06, 1.3, -21.45], lihat: 'Mas Yanto', naik: -0.1, fov: 40, lama: 4.6 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'tunduk', mood: 'malu' }, { t: 1.9, siapa: 'Mas Yanto', klip: 'rentang', lihat: 'Farel' }, { t: 2.4, siapa: 'Farel', klip: 'angguk' }, { t: 2.8, siapa: 'Mas Yanto', klip: null }] },
    // ia keluar lewat ujung jemurannya, lalu memandu dari titik itu juga
    { lama: 2.5, kamera: { dari: [-31.6, 1.65, -23.2], ke: [-31.7, 1.66, -23.4], lihat: 'Mas Yanto', naik: -0.2, fov: 46, lama: 2.6 }, isyarat: [{ siapa: 'Mas Yanto', ke: { x: -33.72, z: -19.32 }, laju: 1.8, klip: null, lihat: null }, { siapa: 'Farel', klip: null, lihat: 'Mas Yanto' }, { t: 0.75, siapa: 'Mas Yanto', ke: { x: -34.25, z: -20.1 }, laju: 1.8 }, { t: 1.3, siapa: 'Mas Yanto', ke: { x: J.x, z: J.z }, laju: 1.8 }, { t: 1.2, siapa: 'Farel', hadap: J }] },
  ],
};

/** Ketemu di tempat lain: karung, belakang rumah, atau samping rumah. Kameranya memakai arah Farel datang, yang pasti tidak terhalang tembok. */
const cumaKucing: Lakon = {
  get farel() { return { hadap: S }; }, langsung: true, tinggal: ['Mas Yanto'], pemeran: { 'Mas Yanto': S }, awal: [{ siapa: 'Mas Yanto', klip: 'jongkok', mood: 'kaget' }],
  get babak(): Babak[] {
    const f = kejaran.farel ?? LETAK.yantoKeluar, l = Math.hypot(f.x - S.x, f.z - S.z) || 1, u = { x: (f.x - S.x) / l, z: (f.z - S.z) / l }, k = (m: number, kiri: number, y: number): P3 => t3(S.x + u.x * m - u.z * kiri, y, S.z + u.z * m + u.x * kiri), K = LETAK.yantoKeluar, j = Math.hypot(K.x - S.x, K.z - S.z) || 1, LUAR = t3(K.x + ((K.x - S.x) / j) * 2.3, 1.7, K.z + ((K.z - S.z) / j) * 2.3);
    return [
      { siapa: 'Mas Yanto', teks: 'Nggak ada orang di sini. Cuma kucing. Meong.', jeda: 0.4, kamera: { dari: k(l + 0.9, -0.55, 1.45), ke: k(l + 0.65, -0.5, 1.4), lihat: [S.x, 0.75, S.z], fov: 46, fovKe: 40, lama: 4.6 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'jongkok' }, { siapa: 'Farel', lihat: 'Mas Yanto', mood: 'kaget' }, { t: 1.6, siapa: 'Farel', klip: 'pinggang', mood: 'senang' }] },
      { siapa: 'Mas Yanto', teks: 'Uangnya di kaleng, di bawah bangku pangkalan. Ayo, ke sana.', jeda: 0.1, kamera: { dari: k(l + 0.35, -0.45, 1.35), ke: k(l + 0.2, -0.42, 1.35), lihat: 'Mas Yanto', naik: -0.15, fov: 46, lama: 4.6 }, isyarat: [{ siapa: 'Mas Yanto', klip: null, lihat: 'Farel', mood: 'malu', hadap: f }, { t: 0.5, siapa: 'Mas Yanto', klip: 'tunduk' }, { t: 1.9, siapa: 'Mas Yanto', klip: 'rentang' }, { siapa: 'Farel', klip: null }, { t: 2.4, siapa: 'Farel', klip: 'angguk' }, { t: 2.8, siapa: 'Mas Yanto', klip: null }] },
      // ia berdiri dan keluar dari tempatnya, lalu memandu dari titik itu juga
      { lama: Math.max(1.6, Math.hypot(K.x - S.x, K.z - S.z) / 2.1 + 0.3), kamera: { dari: LUAR, lihat: 'Mas Yanto', naik: -0.25, fov: 50, lama: 2.6 }, isyarat: [{ siapa: 'Mas Yanto', ke: K, laju: 2.1, klip: null, lihat: null }, { siapa: 'Farel', klip: null, lihat: 'Mas Yanto', hadap: K }] },
    ];
  },
};

// ---------- I. pangkalan ----------
const Y = LETAK.pangkalan['Mas Yanto'], F: P2 = { x: -8.9, z: 4.9 }, AMBIL: P2 = { x: -6.4, z: 7.62 }, SERAH: P2 = { x: -7.78, z: 5.6 }, BANGKU_KOSONG: P2 = { x: -6.15, z: 8.22 }, BAWAH: P2 = { x: -6.4, z: 7.12 }, MENYERAH: P2 = { x: -6.88, z: 6.55 };
const BAPAK = ['Bapak 1', 'Bapak 2'], ke = Math.atan2(F.x - Y.x, F.z - Y.z);
/** Kalengnya dipeluk di depan dada. */
const peluk = (kocok: number) => (t: number): P3 => [Y.x + Math.sin(ke) * 0.24, 1.06 + Math.sin(t * 21) * 0.035 * kocok, Y.z + Math.cos(ke) * 0.24];
const empatRibu: Lakon = {
  farel: { di: F, hadap: Y }, sepi: true, tembus: true, tinggal: BAPAK, pemeran: { ...LETAK.pangkalan, 'Bapak 1': LETAK.bapakPangkalan[0], 'Bapak 2': LETAK.bapakPangkalan[1] }, awal: [{ siapa: 'Bapak 1', lihat: 'Bapak 2' }, { siapa: 'Bapak 2', lihat: 'Bapak 1' }, { siapa: 'Rangga', klip: 'lipatTangan' }],
  babak: [
    // Mas Yanto mengambil kalengnya, dan semua orang menoleh
    { lama: 3.7, acara: [[1.75, 'kalengAmbil']], kamera: { dari: t3(-12.7, 1.95, 2.7), ke: t3(-12, 1.8, 3), lihat: t3(-7, 0.95, 6.6), fov: 46, lama: 3.9 },
      isyarat: [{ siapa: 'Bapak 2', klip: 'bicaraC' }, { siapa: 'Mas Yanto', ke: AMBIL, laju: 1.9 }, { t: 1, siapa: ['Rangga', 'Dafa'], lihat: 'Farel' }, { t: 1.15, siapa: 'Mas Yanto', hadap: { x: -6.1, z: 8.2 }, klip: 'pungut' }, { t: 1.3, siapa: BAPAK, lihat: 'Farel' }, { t: 1.75, siapa: 'Mas Yanto', bawaKiri: 'kaleng' }, { t: 2.2, siapa: 'Mas Yanto', klip: null, ke: { x: Y.x, z: Y.z }, laju: 1.7 }] },
    { siapa: 'Rangga', teks: 'Baca aja keras-keras di depan orang. Pasti langsung bayar!', jeda: 0.2, kamera: { dari: t3(-7.7, 1.22, 4.5), ke: t3(-7.85, 1.2, 4.55), lihat: t3(-9.25, 0.95, 5.35), fov: 44, lama: 4.4 },
      isyarat: [{ siapa: 'Rangga', ke: { x: -9.45, z: 5.35 }, laju: 1.7, klip: null }, { siapa: 'Farel', bawa: 'bukuUtang' }, { t: 0.8, siapa: 'Rangga', hadap: F, lihat: 'Farel', klip: 'bisik' }, { t: 0.9, siapa: 'Farel', lihat: 'Rangga' }, { t: 1.3, siapa: 'Mas Yanto', hadap: F, raihKiri: peluk(0), lihat: 'Farel' }, { t: 2.2, siapa: 'Rangga', klip: 'telunjuk' }] },
    { pilih: true, kamera: { dari: t3(-6.05, 1.5, 4.8), ke: t3(-6.25, 1.46, 4.82), lihat: t3(-8.6, 1.05, 5.15), fov: 44, fovKe: 41, lama: 7 }, isyarat: [{ siapa: 'Mas Yanto', hadap: F, raihKiri: peluk(0), mood: 'malu' }, { siapa: 'Rangga', klip: null, mood: 'senang' }, { siapa: 'Farel', lihat: 'Rangga' }, { t: 1.2, siapa: 'Farel', lihat: [F.x + 0.3, 0.65, F.z + 0.2] }, { t: 2.6, siapa: 'Farel', lihat: 'Mas Yanto' }],
      tunggu: [{ siapa: 'Mas Yanto', raihKiri: peluk(1), bunyi: 'coin' }] },
  ],
  cabang: {
    baik: [
      { siapa: 'Farel', teks: 'Empat ribu, Mas. Hari ini, ya.', jeda: 0.25, kamera: { dari: t3(-7.75, 1.22, 5.05), ke: t3(-7.85, 1.2, 5.05), lihat: 'Farel', naik: -0.08, fov: 40, lama: 3 }, isyarat: [{ siapa: 'Farel', bawa: null, klip: 'terima', lihat: 'Mas Yanto', mood: 'senang' }, { siapa: 'Mas Yanto', raihKiri: peluk(0) }] },
      { siapa: 'Mas Yanto', teks: 'Iya, iya, nyerah! Nih, empat ribu. Gigih banget kamu.', lama: 4.4, jeda: 0.5, kamera: { dari: t3(-6.35, 1.4, 3.7), ke: t3(-6.45, 1.35, 3.85), lihat: t3(-7.5, 1.02, 5.8), fov: 40, fovKe: 37, lama: 4.8 },
        isyarat: [{ siapa: 'Farel', ke: SERAH, laju: 1.3, hadap: Y }, { siapa: 'Mas Yanto', mood: 'senang' }, { t: 0.7, siapa: 'Mas Yanto', bawa: 'empatRibu', klip: 'beri', bunyi: 'coin', hadap: SERAH }, { t: 1.5, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mas Yanto', sisi: 'R' } }, { t: 2.1, siapa: 'Farel', bawa: 'empatRibu' }, { t: 2.11, siapa: 'Mas Yanto', bawa: null, klip: null }, { t: 2.8, siapa: 'Mas Yanto', sentuh: { siapa: 'Farel', di: 'kepala' } }, { t: 2.9, siapa: 'Farel', klip: null }] },
      { lama: 1.8, acara: [[0.2, 'kalengTaruh']], kamera: { dari: t3(-2.7, 1.42, 5.6), ke: t3(-2.85, 1.4, 5.8), lihat: t3(-4.55, 0.95, 8.2), fov: 34, lama: 2 }, isyarat: [{ siapa: 'Mas Yanto', sentuh: null }, { siapa: BAPAK, klip: 'tertawa', mood: 'senang' }, { t: 0.2, siapa: 'Mas Yanto', bawaKiri: null, raihKiri: null }, { t: 0.4, siapa: 'Farel', bawa: null }] },
      { lama: 1.7, kamera: { dari: t3(-8, 1.25, 3.95), ke: t3(-8.1, 1.24, 4), lihat: 'Rangga', naik: -0.08, fov: 40, lama: 1.9 }, isyarat: [{ siapa: 'Rangga', klip: 'angkatBahu', mood: 'biasa', lihat: 'Farel' }] },
    ],
    malu: [
      // Farel memutari Mas Yanto, lalu naik ke ujung bangku yang kosong
      { lama: 2.1, kamera: { dari: t3(-9.6, 1.6, 3.4), ke: t3(-9.3, 1.55, 3.6), lihat: 'Farel', lihatKe: t3(-6.2, 1.1, 8), fov: 46, lama: 2.1 }, isyarat: [{ siapa: 'Farel', ke: { x: -7.95, z: 7 }, laju: 3.3, mood: 'biasa', lihat: null }, { siapa: 'Mas Yanto', raihKiri: peluk(0), lihat: 'Farel' }, { t: 0.75, siapa: 'Farel', ke: { x: -6.35, z: 7.25 }, laju: 3.3 }, { t: 1.35, siapa: 'Farel', ke: BANGKU_KOSONG, laju: 2.6 }] },
      { siapa: 'Farel', teks: 'Bapak-bapak! Mas Yanto utangnya belum dibayar, nih!', jeda: 0.5, kamera: { dari: t3(-6.45, 0.55, 5.75), ke: t3(-6.4, 0.6, 6), lihat: [BANGKU_KOSONG.x, 1.35, BANGKU_KOSONG.z], fov: 44, lama: 3.8 }, isyarat: [{ siapa: 'Farel', ke: BANGKU_KOSONG, laju: 3, hadap: { x: -6.6, z: 5 }, klip: 'naikBangku' }, { siapa: BAPAK, klip: null, lihat: 'Farel', mood: 'kaget' }, { t: 1.4, siapa: 'Mas Yanto', mood: 'malu' }, { t: 1.8, siapa: 'Farel', lihat: 'Bapak 2' }] },
      { siapa: 'Mas Yanto', teks: 'Aduh, Dek... nggak usah teriak juga.', lama: 3.9, jeda: 0.4, kamera: { dari: t3(-7.75, 1.32, 8.15), ke: t3(-7.7, 1.3, 8), lihat: t3(-6.7, 1.05, 6.75), fov: 40, lama: 4 },
        isyarat: [{ siapa: 'Farel', klip: null, bawa: null, ke: BAWAH, laju: 2.6, hadap: MENYERAH, lihat: 'Mas Yanto' }, { siapa: 'Mas Yanto', raihKiri: null, ke: MENYERAH, laju: 1.2, klip: 'tunduk', lihat: [-6.6, 0.2, 7.2] }, { t: 1, siapa: 'Mas Yanto', hadap: BAWAH, bawa: 'empatRibu', klip: 'beri' }, { t: 1.7, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mas Yanto', sisi: 'R' } }, { t: 2.3, siapa: 'Farel', bawa: 'empatRibu' }, { t: 2.31, siapa: 'Mas Yanto', bawa: null, klip: 'murung' }, { t: 2.9, siapa: 'Farel', klip: null, mood: 'biasa' }] },
      { siapa: 'Rangga', teks: 'Mukanya Mas Yanto! Kamu lihat, nggak?', jeda: 0.2, kamera: { dari: t3(-10.95, 1.4, 3.85), ke: t3(-10.88, 1.38, 3.95), lihat: t3(-9.55, 1.02, 5.7), fov: 48, lama: 3 }, isyarat: [{ siapa: 'Rangga', hadap: { x: -10.5, z: 5.9 }, klip: 'tertawa', mood: 'senang', lihat: 'Dafa' }, { siapa: 'Dafa', klip: 'tertawa', mood: 'senang' }, { siapa: 'Farel', bawa: null }, { siapa: 'Bapak 1', lihat: 'Bapak 2', mood: 'biasa' }, { siapa: 'Bapak 2', lihat: 'Bapak 1', mood: 'biasa' }] },
      // dua bapak itu pergi; tidak ada yang tertawa selain Rangga dan Dafa
      { lama: 3, acara: [[2.9, 'kalengTaruh']], kamera: { dari: t3(-8.2, 1.6, 6.4), ke: t3(-8.3, 1.62, 6.35), lihat: t3(-4.4, 0.95, 7.9), fov: 44, lama: 3.2 }, isyarat: [{ t: 0.3, siapa: 'Bapak 1', ke: { x: -1.6, z: 8.35 }, laju: 1.3, lihat: null }, { t: 0.8, siapa: 'Bapak 2', ke: { x: -2.4, z: 8.45 }, laju: 1.3, lihat: null }, { t: 1, siapa: 'Farel', lihat: 'Bapak 2', mood: 'malu' }, { t: 2.9, siapa: 'Mas Yanto', bawaKiri: null }] },
    ],
  },
};

// ---------- J. warung ---------- (tinggi dihitung dari tanah)
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, y, p.z]; };
const BUKU = w3(0.66, 1.12, 0.95), UANG = w3(0.8, 1.19, 1.1), DI_MEJA = w3(0.72, 1.17, 1.0);
/** Satu garis lurus di baris Mas Yanto. */
const coret = (t: number): P3 => w3(0.58 + 0.13 * Math.min(1, Math.max(0, (t - 0.35) / 0.6)), 1.192, 0.93);
const setor = (akhir: string, malu: boolean): Lakon => ({
  farel: { di: dw(0.72, 1.85), hadap: dw(0.62, 0.45) }, langsung: true, potong: true, tembus: true, pemeran: { Mbah: { ...dw(0.62, 0.45), yaw: W.rot } }, awal: [{ siapa: 'Mbah', lihat: 'Farel', bawa: 'pulpen' }, { siapa: 'Farel', bawa: 'empatRibu', lihat: 'Mbah', mood: malu ? 'biasa' : 'senang' }],
  babak: [
    { siapa: 'Farel', teks: 'Ini, Mbah. Empat ribu.', lama: 3, jeda: 0.5, acara: [[0, 'bukuBuka']], kamera: { dari: w3(2.3, 1.55, 1.75), ke: w3(2.15, 1.5, 1.65), lihat: w3(0.68, 1.12, 1.15), fov: 42, lama: 3.2 }, isyarat: [{ t: 0.5, siapa: 'Farel', raih: () => UANG }, { t: 0.9, siapa: 'Mbah', raihKiri: () => DI_MEJA, lihat: BUKU }, { t: 1.7, siapa: 'Mbah', bawaKiri: 'empatRibu' }, { t: 1.71, siapa: 'Farel', bawa: null, raih: null }] },
    { lama: 1.5, kamera: { dari: w3(0.72, 1.95, 1.34), ke: w3(0.7, 1.88, 1.3), lihat: BUKU, fov: 36, lama: 1.8 }, isyarat: [{ siapa: 'Mbah', klip: 'menulis', raih: coret, raihKiri: null, lihat: BUKU }] },
    { siapa: 'Mbah', teks: akhir, jeda: malu ? 1 : 0.7, kamera: { dari: w3(0.64, 1.6, 1.52), ke: w3(0.62, 1.58, 1.44), lihat: 'Mbah', naik: -0.1, fov: 40, fovKe: 38, lama: 3.6 },
      isyarat: malu ? [{ siapa: 'Mbah', raih: null, klip: null, mood: 'sedih', lihat: BUKU }, { t: 1.5, siapa: 'Mbah', lihat: 'Farel' }, { t: 1.2, siapa: 'Farel', mood: 'malu', klip: 'tunduk' }] : [{ siapa: 'Mbah', raih: null, klip: null, mood: 'senang', lihat: 'Farel' }, { t: 1.4, siapa: 'Farel', klip: 'angguk' }] },
    // uangnya masuk kaleng titipan agen
    { lama: LAMA_KALENG + 0.1, acara: [[LAMA_KALENG - 0.4, 'bukuTutup']], kamera: { dari: w3(-0.1, 1.85, 1.5), ke: w3(0, 1.8, 1.46), lihat: w3(0.78, 1.26, 0.72), fov: 42, lama: LAMA_KALENG + 0.2 }, isyarat: [{ siapa: 'Mbah', bawaKiri: null, bawa: 'empatRibu' }, { siapa: 'Farel', lihat: w3(0.76, 1.25, 0.84) }, ...masukKaleng(0.05)] },
    { lama: 1.4, kamera: { dari: w3(0.74, 1.5, 0.72), ke: w3(0.73, 1.48, 0.82), lihat: 'Farel', naik: -0.12, fov: 40, lama: 1.6 }, isyarat: [{ siapa: 'Farel', klip: malu ? 'murung' : null, lihat: malu ? null : 'Mbah', mood: malu ? 'malu' : 'senang' }, { siapa: 'Mbah', bawaKiri: null, bawa: null }] },
  ],
});

export const HARI5_YANTO: Record<string, Lakon> = { lagiTidur: motorDitinggal, cumaJemuran, cumaKucing, empatRibu, setorYanto: setor('Pas. Orangnya masih ketawa, kan?', false), setorYantoMalu: setor('Suaramu kedengaran sampai sini, Le.', true) };
