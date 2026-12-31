import { PLACES, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { DI_SAMPING, KEPALA_TIDUR, MOGOK, SIAP, SPREI, kejaran } from './pelarianAturan';
import type { Babak, Kamera, Lakon, P3 } from './sutradara';
import { LETAK, hadap } from './tokoh';

// Hari 5, adegan F sampai J: punya sepeda, lagi tidur, cuma jemuran, empat ribu, dan setor ke Mbah. Motor, sprei, dan kalengnya digerakkan pelarian.ts lewat `acara`.
const t3 = (x: number, y: number, z: number): P3 => [x, walkHeight(x, z) + y, z];

// ---------- F. gang di depan rumah ----------
/** Dimulai begitu Farel turun dari sepedanya, dan diakhiri saat ia menginjak pedal: kegiatan `kejar` menyambung di frame yang sama. */
const punyaSepeda: Lakon = {
  farel: { di: DI_SAMPING, hadap: { x: SIAP.x - 7, z: SIAP.z - 1 } }, langsung: true, tinggal: ['Mas Yanto'], pemeran: { 'Mas Yanto': hadap({ x: -3.8, z: -32.2 }, SIAP) },
  babak: [
    { lama: 4.1, acara: [[0, 'sepedaSiap'], [0, 'yantoLewat']], kamera: { dari: t3(-23.5, 1.02, -33.8), ke: t3(-23.3, 1.08, -33.75), lihat: t3(-12, 1, -34.2), fov: 40, fovKe: 37, lama: 4.2 },
      isyarat: [{ siapa: 'Farel', lihat: [SIAP.x - 0.4, 0.8, SIAP.z] }, { siapa: 'Mas Yanto', mood: 'senang' }, { t: 0.7, siapa: 'Mas Yanto', bunyi: 'siul' }, { t: 1.2, siapa: 'Farel', lihat: 'Mas Yanto', hadap: { x: -12, z: -34.5 } }, { t: 2, siapa: 'Farel', mood: 'kaget' }] },
    { siapa: 'Mas Yanto', teks: 'Lho, kok kamu punya sepeda?!', jeda: 0.15, kamera: { dari: t3(-27.6, 1.4, -33.1), ke: t3(-27.9, 1.4, -33), lihat: 'Mas Yanto', naik: -0.06, fov: 36, lama: 3 }, isyarat: [{ siapa: 'Mas Yanto', mood: 'kaget', lihat: 'Farel' }, { t: 0.5, siapa: 'Farel', mood: 'kesal', klip: 'telunjuk' }] },
    { siapa: 'Farel', teks: 'Mas Yanto! Tunggu!', jeda: 0, kamera: { dari: t3(-18.9, 1.42, -32.5), ke: t3(-19.6, 1.34, -32.7), lihat: t3(-27, 0.95, -34.1), fov: 44, fovKe: 48, lama: 2 }, isyarat: [{ siapa: 'Farel', klip: 'tunjuk', lihat: 'Mas Yanto', hadap: { x: SIAP.x - 7, z: SIAP.z - 0.8 } }, { t: 0.2, siapa: 'Mas Yanto', lihat: null }] },
  ],
};

// ---------- G. pos ronda ----------
const POS = TEMPAT.pos, dp = (u: number, v: number) => diTapak(POS, u, v), p3 = (u: number, y: number, v: number): P3 => { const q = dp(u, v); return [q.x, y, q.z]; };
const DATANG = dp(4, 5.4), DEKAT = dp(0.4, 3.6), TEPI = dp(0.45, 1.8), KEPALA: P3 = [KEPALA_TIDUR.x, KEPALA_TIDUR.y, KEPALA_TIDUR.z], TANGKI: P3 = [MOGOK.x + Math.sin(MOGOK.yaw) * 0.22, 0.86, MOGOK.z + Math.cos(MOGOK.yaw) * 0.22], GANG: P2 = { x: -42, z: -4 };
/** Farel lebih dulu sampai: ia berdiri di tengah jalan, tepat di depan motornya. Sesudahnya ia memutari motor itu ke depan pos. */
const CEGAT: P2 = { x: MOGOK.x + Math.sin(MOGOK.yaw) * 2.3, z: MOGOK.z + Math.cos(MOGOK.yaw) * 2.3 }, MEMUTAR: P2 = { x: MOGOK.x - 0.1, z: MOGOK.z - 1.3 };
/** Titik di dekat Farel yang mencegat: `maju` searah motornya, `sisi` ke samping, `y` tingginya. */
const diJalan = (maju: number, sisi: number, y: number): P3 => t3(CEGAT.x + Math.sin(MOGOK.yaw) * maju + Math.cos(MOGOK.yaw) * sisi, y, CEGAT.z + Math.cos(MOGOK.yaw) * maju - Math.sin(MOGOK.yaw) * sisi);
const goyang = (t: number): P3 => [TANGKI[0] + Math.sin(t * 13) * 0.035, TANGKI[1], TANGKI[2] + Math.sin(t * 13) * 0.02];
const bensin = (kamera: Kamera): Babak => ({ siapa: 'Mas Yanto', teks: 'Yah... bensinnya habis.', jeda: 0.35, kamera, isyarat: [{ siapa: 'Mas Yanto', mood: 'sedih', lihat: TANGKI, raih: goyang }, { t: 1.7, siapa: 'Mas Yanto', raih: null }] });
const mogok = (cegat: boolean): Babak[] => cegat ? [
  { lama: 3.7, acara: [[0, 'yantoMogok']], kamera: { dari: diJalan(1.7, 1.25, 1.4), ke: diJalan(1.35, 1.15, 1.35), lihat: diJalan(-2.6, 0.1, 0.95), fov: 46, lama: 3.8 }, isyarat: [{ siapa: 'Farel', klip: 'rentang', mood: 'kesal', lihat: 'Mas Yanto' }, { t: 1.4, siapa: 'Mas Yanto', mood: 'kaget', lihat: 'Farel' }] },
  bensin({ dari: t3(CEGAT.x + 0.3, 1.2, CEGAT.z + 0.9), ke: t3(CEGAT.x + 0.1, 1.2, CEGAT.z + 0.85), lihat: 'Mas Yanto', naik: -0.12, fov: 40, lama: 3 }),
] : [
  { lama: 3.7, acara: [[0, 'yantoMogok']], kamera: { dari: t3(-25.6, 0.85, 1.75), ke: t3(-26, 0.95, 1.65), lihat: 'Mas Yanto', naik: -0.25, fov: 40, lama: 3.6 }, isyarat: [{ t: 0.8, siapa: 'Mas Yanto', mood: 'kaget', lihat: TANGKI }] },
  bensin({ dari: t3(-26.55, 1.15, 1.3), ke: t3(-26.75, 1.15, 1.2), lihat: 'Mas Yanto', naik: -0.12, fov: 38, lama: 3 }),
];
const tidur = (cegat: boolean): Babak[] => [
  // dari dalam pos: ia melihat Farel, turun dari motor, berlari, melompat naik ke lantainya, lalu berbaring
  { lama: 3.5, acara: [[0.3, 'yantoTurun']], kamera: { dari: p3(1.35, 1.7, -0.8), ke: p3(1.3, 1.62, -0.7), lihat: p3(-1.4, 0.95, 2.4), lihatKe: p3(-0.3, 0.85, 1.4), fov: 54, lama: 3 },
    isyarat: [{ siapa: 'Mas Yanto', mood: 'kaget', lihat: null, klip: null, raih: null }, { t: cegat ? 0.6 : 0, siapa: 'Farel', ke: cegat ? MEMUTAR : DEKAT, laju: cegat ? 2.4 : 2, klip: null, lihat: null }, ...(cegat ? [{ t: 1.9, siapa: 'Farel', ke: DEKAT, laju: 2.2 }] : []), { t: 2.2, siapa: 'Mas Yanto', klip: 'tidurDatar' as const, merem: true }] },
  { siapa: 'Mas Yanto', teks: 'Hhhh... Mas Yanto lagi tidur...', jeda: 0.3, kamera: { dari: p3(-0.55, 2.12, -0.5), ke: p3(-0.4, 2.02, -0.35), lihat: p3(0.25, 0.8, 0.95), fov: 54, lama: 4 }, isyarat: [{ siapa: 'Farel', ke: TEPI, laju: 1.6, hadap: KEPALA_TIDUR, lihat: KEPALA }, { siapa: 'Mas Yanto', mood: 'biasa', klip: 'tidurDatar', merem: true }, { t: 1.6, siapa: 'Farel', klip: 'pinggang', mood: 'kesal' }] },
  // satu matanya mengintip, lalu cepat-cepat terpejam lagi
  { lama: 2.7, acara: [[0.8, 'yantoMelek']], kamera: { dari: p3(1.42, 1.2, 0.95), ke: p3(1.34, 1.16, 0.9), lihat: KEPALA, fov: 34, fovKe: 30, lama: 2.8 }, isyarat: [{ siapa: 'Farel', bawa: 'bukuUtang', klip: 'pamer' }, { siapa: 'Mas Yanto', klip: 'tidurDatar' }, { t: 1.05, siapa: 'Mas Yanto', merem: false, mood: 'kaget' }, { t: 1.85, siapa: 'Mas Yanto', merem: true, mood: 'biasa' }] },
  // Farel menunduk mencari halamannya. Yang terdengar hanya sandal yang menjauh
  { lama: 2.3, acara: [[0, 'yantoHilang']], kamera: { dari: p3(1.5, 1.42, 0.75), ke: p3(1.42, 1.4, 0.82), lihat: p3(0.45, 1.05, 1.75), fov: 42, lama: 2.4 }, isyarat: [{ siapa: 'Mas Yanto', klip: null, merem: false, mood: 'biasa' }, { siapa: 'Farel', klip: 'amati', bawa: 'bukuTerbuka', lihat: p3(0.4, 0.6, 1.3) }] },
  { lama: 1.3, kamera: { dari: p3(1.35, 1.62, 3.2), ke: p3(1.25, 1.58, 3.05), lihat: p3(0.1, 0.85, 0.9), fov: 44, lama: 1.5 }, isyarat: [{ siapa: 'Farel', klip: null, lihat: KEPALA }, { t: 0.35, siapa: 'Farel', klip: 'kaget', mood: 'kaget' }] },
  // punggungnya berbelok masuk ke gang kecil
  { lama: 2.6, kamera: { dari: t3(-29.2, 1.65, 1.45), ke: t3(-29.4, 1.62, 1.35), lihat: 'Mas Yanto', naik: -0.35, fov: 38, fovKe: 34, lama: 2.8 }, isyarat: [{ siapa: 'Farel', bawa: null, mood: 'kesal', lihat: 'Mas Yanto', hadap: GANG }, { t: 0.7, siapa: 'Farel', klip: 'tunjuk' }] },
];
/** Pembukanya mengikuti siapa yang lebih dulu sampai di pos ronda, jadi dibaca saat adegannya dimulai. */
const lagiTidur: Lakon = {
  get farel() { return kejaran.dicegat ? { di: CEGAT, hadap: MOGOK } : { di: DATANG, hadap: POS }; }, get babak() { return [...mogok(kejaran.dicegat), ...tidur(kejaran.dicegat)]; },
  langsung: true, sepi: true, tinggal: ['Mas Yanto'], pemeran: { 'Mas Yanto': LETAK.yantoPos },
};

// ---------- H. jemuran Warga 16 ----------
const J = PLACES.jemuran, S = LETAK.yantoJemuran, DI_KAIN: P2 = { x: -32.1, z: -21.1 };
const cumaJemuran: Lakon = {
  farel: { di: { x: -31.6, z: -21.9 }, hadap: SPREI }, langsung: true, tinggal: ['Mas Yanto'], pemeran: { 'Mas Yanto': S }, awal: [{ siapa: 'Mas Yanto', klip: 'jinjit', mood: 'kaget' }],
  babak: [
    { siapa: 'Farel', teks: 'Mas Yanto! Aku lihat kakinya, lho!', jeda: 0.2, kamera: { dari: [-33.7, 0.2, -21.5], ke: [-33.5, 0.22, -21.2], lihat: [S.x, 0.42, S.z], fov: 42, lama: 3.4 }, isyarat: [{ t: 0.3, siapa: 'Farel', ke: DI_KAIN, laju: 1, hadap: SPREI, lihat: [S.x, 0.2, S.z] }, { t: 1.3, siapa: 'Farel', klip: 'telunjuk' }] },
    { siapa: 'Mas Yanto', teks: 'Nggak ada orang di sini. Cuma jemuran.', jeda: 0.3, kamera: { dari: [-31.2, 1.25, -22.6], ke: [-31.3, 1.2, -22.3], lihat: [-32.55, 0.85, -19.8], fov: 42, lama: 3.8 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'engklek' }, { siapa: 'Farel', klip: 'pinggang', lihat: [SPREI.x, 1.1, SPREI.z], mood: 'senang' }] },
    { lama: 2.2, acara: [[0.35, 'spreiJatuh']], kamera: { dari: [-35.4, 1.45, -21.5], ke: [-35.1, 1.42, -21.4], lihat: [-32.35, 0.95, -20], fov: 40, lama: 2.4 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'tunduk' }, { t: 0.4, siapa: 'Farel', klip: 'kaget' }, { t: 0.9, siapa: 'Farel', klip: 'tertawa', mood: 'senang' }] },
    { siapa: 'Mas Yanto', teks: 'Uangnya di kaleng, di bawah bangku pangkalan. Ayo, ke sana.', jeda: 0.1, acara: [[1.6, 'spreiLepas']], kamera: { dari: [-34.12, 1.28, -21.6], ke: [-34.06, 1.3, -21.45], lihat: 'Mas Yanto', naik: -0.1, fov: 40, lama: 4.6 }, isyarat: [{ siapa: 'Mas Yanto', klip: 'tunduk', mood: 'malu' }, { t: 1.9, siapa: 'Mas Yanto', klip: 'rentang', lihat: 'Farel' }, { t: 2.4, siapa: 'Farel', klip: 'angguk' }, { t: 2.8, siapa: 'Mas Yanto', klip: null }] },
    // ia keluar lewat ujung jemurannya, lalu memandu dari titik itu juga
    { lama: 2.5, kamera: { dari: [-31.6, 1.65, -23.2], ke: [-31.7, 1.66, -23.4], lihat: 'Mas Yanto', naik: -0.2, fov: 46, lama: 2.6 }, isyarat: [{ siapa: 'Mas Yanto', ke: { x: -33.72, z: -19.32 }, laju: 1.8, klip: null, lihat: null }, { siapa: 'Farel', klip: null, lihat: 'Mas Yanto' }, { t: 0.75, siapa: 'Mas Yanto', ke: { x: -34.25, z: -20.1 }, laju: 1.8 }, { t: 1.3, siapa: 'Mas Yanto', ke: { x: J.x, z: J.z }, laju: 1.8 }, { t: 1.2, siapa: 'Farel', hadap: J }] },
  ],
};

// ---------- I. pangkalan ----------
const Y = LETAK.pangkalan['Mas Yanto'], F: P2 = { x: -8.9, z: 4.9 }, AMBIL: P2 = { x: -6.4, z: 7.62 }, SERAH: P2 = { x: -7.78, z: 5.6 }, BANGKU_KOSONG: P2 = { x: -6.15, z: 8.22 }, BAWAH: P2 = { x: -6.4, z: 7.12 }, MENYERAH: P2 = { x: -6.88, z: 6.55 };
const BAPAK = ['Bapak 1', 'Bapak 2'], ke = Math.atan2(F.x - Y.x, F.z - Y.z);
/** Kalengnya dipeluk di depan dada. */
const peluk = (kocok: number) => (t: number): P3 => [Y.x + Math.sin(ke) * 0.24, 1.06 + Math.sin(t * 21) * 0.035 * kocok, Y.z + Math.cos(ke) * 0.24];
const empatRibu: Lakon = {
  farel: { di: F, hadap: Y }, langsung: true, sepi: true, tembus: true, tinggal: BAPAK, pemeran: { ...LETAK.pangkalan, 'Bapak 1': LETAK.bapakPangkalan[0], 'Bapak 2': LETAK.bapakPangkalan[1] }, awal: [{ siapa: 'Bapak 1', lihat: 'Bapak 2' }, { siapa: 'Bapak 2', lihat: 'Bapak 1' }, { siapa: 'Rangga', klip: 'lipatTangan' }],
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
    { lama: 1.4, acara: [[1.3, 'bukuTutup']], kamera: { dari: w3(0.74, 1.5, 0.72), ke: w3(0.73, 1.48, 0.82), lihat: 'Farel', naik: -0.12, fov: 40, lama: 1.6 }, isyarat: [{ siapa: 'Farel', klip: malu ? 'murung' : null, lihat: malu ? null : 'Mbah', mood: malu ? 'malu' : 'senang' }, { siapa: 'Mbah', bawaKiri: null, bawa: null }] },
  ],
});

export const HARI5_YANTO: Record<string, Lakon> = { punyaSepeda, lagiTidur, cumaJemuran, empatRibu, setorYanto: setor('Pas. Orangnya masih ketawa, kan?', false), setorYantoMalu: setor('Suaramu kedengaran sampai sini, Le.', true) };
