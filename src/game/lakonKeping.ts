import { TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { pointBlocked } from '../world/collision';
import { BUKU_JATUH, DAFA } from './kepingAturan';
import type { Babak, Kamera, Lakon, P3 } from './sutradara';

// Hari 2, sesudah upah: keping gambar Dafa yang hilang. Juga dua adegan sesudahnya yang diputar di tempat mereka bertemu: halaman emas yang kosong, dan gaco besi.
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TUNGGU = dw(1.7, 3.4), DAFA_SAMPAI = dw(2.55, 4.75), DAFA_LARI = dw(3.3, 7.8);

// ---------- sudut lapangan ----------
const B = BUKU_JATUH, b = (x: number, z: number): P2 => ({ x: B.x + x, z: B.z + z }), b3 = (x: number, y: number, z: number): P3 => [B.x + x, walkHeight(B.x + x, B.z + z) + y, B.z + z];
/** Farel jongkok di sebelah timur bukunya; Dafa mencari jauh di sisi lain, lalu berlari kembali. */
const MULAI = b(3.4, -1.5), DI_BUKU = b(0.27, -0.01), SANA = b(11.5, 2.4), BALIK = b(1.72, 0.42), BERDUA = b(0.75, 0.1);
const periksaTangan = (s: 1 | -1) => (): P3 => b3(1.45 + s * 0.04, 0.52, 0.33 - s * 0.125), DI_TANAH = b3(0, 0.05, 0);
/** Farel menutup bukunya dan mengangkatnya dari rumput. */
const angkat: Babak = { lama: 1.7, kamera: { dari: b3(-0.95, 0.85, 0.95), ke: b3(-0.9, 0.95, 0.9), lihat: b3(0.2, 0.4, 0), lihatKe: b3(0.24, 0.72, 0), fov: 46, lama: 1.7 }, acara: [[0.6, 'bukuKepingAmbil']],
  isyarat: [{ siapa: 'Farel', klip: 'pungut', lihat: DI_TANAH, raihKiri: () => b3(0.07, 0.06, 0.05) }, { t: 0.6, siapa: 'Farel', bawaKiri: 'bukuKeping', dari: DI_TANAH, raihKiri: () => b3(0.07, 0.09, 0.05) }, { t: 0.95, siapa: 'Farel', klip: null, raihKiri: null, lihat: null }] };
/** Dafa memeriksa bukunya: dipegang terbuka di depan dada, ditunjuk satu-satu. */
const periksa: Kamera = { dari: b3(0.5, 1.3, 1.95), ke: b3(0.62, 1.27, 1.8), lihat: b3(1.6, 0.76, 0.38), fov: 38, lama: 4.5 };
const serah = (buku: 'bukuKepingBuka' | 'bukuKepingKosong'): Babak[] => [
  { siapa: 'Farel', teks: 'Daf! Ketemu!', jeda: 0.2, kamera: { dari: b3(2.5, 1.3, 1.5), ke: b3(2.35, 1.28, 1.4), lihat: 'Farel', naik: -0.12, fov: 42, lama: 3, geser: 0.7 },
    isyarat: [{ siapa: 'Farel', klip: null, ke: BERDUA, laju: 1, hadap: SANA, lihat: null }, { t: 0.3, siapa: 'Farel', klip: 'lambai', lihat: 'Dafa', mood: buku === 'bukuKepingBuka' ? 'senang' : 'biasa' }, { siapa: 'Dafa', hadap: b(0.5, 0), mood: 'kaget' }] },
  { siapa: 'Dafa', teks: 'Mana? Mana?', lama: 2.7, kamera: { dari: b3(-0.9, 1.5, 1.9), ke: b3(-0.7, 1.45, 1.7), lihat: b3(2.4, 0.85, 0.5), fov: 44, lama: 3.2 },
    isyarat: [{ siapa: 'Dafa', ke: BALIK, laju: 5.2, mood: 'senang', hadap: BERDUA }, { t: 1.2, siapa: 'Farel', klip: null, hadap: BALIK, lihat: 'Dafa' }, { t: 1.9, siapa: 'Dafa', hadap: BERDUA, lihat: 'Farel' }] },
  { lama: 2.4, kamera: { dari: b3(1.1, 1.25, 2.7), ke: b3(1.15, 1.2, 2.5), lihat: b3(1.24, 0.72, 0.27), fov: 38, lama: 2.6 },
    isyarat: [{ siapa: 'Farel', klip: 'beri', bawaKiri: null, bawa: 'bukuKeping' }, { t: 0.35, siapa: 'Dafa', klip: 'terima', sambut: { dari: 'Farel', sisi: 'R' } }, { t: 1, siapa: 'Farel', bawa: null, klip: null }, { t: 1, siapa: 'Dafa', bawa: 'bukuKeping', klip: null, raih: null }, { t: 1.6, siapa: 'Dafa', bawa: buku, raih: periksaTangan(1), raihKiri: periksaTangan(-1), lihat: b3(1.45, 0.52, 0.33) }] },
];
/** Dafa mengeluarkan buku keduanya dari tas, lalu memberikannya. */
const bukuKedua = (akhir: Babak[]): Babak[] => [
  { siapa: 'Dafa', teks: 'Ini, aku punya buku satu lagi. Buat kamu.', jeda: 0.2, kamera: { dari: b3(1.05, 1.3, 2.75), ke: b3(1.1, 1.25, 2.55), lihat: b3(1.26, 0.76, 0.27), fov: 40, lama: 4.5 },
    isyarat: [{ siapa: 'Dafa', bawa: null, bawaKiri: 'bukuKeping', raihKiri: null, klip: null, raih: () => b3(1.93, 0.74, 0.44), mood: 'senang' }, { t: 0.75, siapa: 'Dafa', bawa: 'bukuKepingFarel', dari: b3(1.86, 0.66, 0.47), raih: () => b3(1.93, 0.74, 0.44) }, { t: 1.05, siapa: 'Dafa', raih: null, klip: 'beri', lihat: 'Farel' }, { t: 1.6, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Dafa', sisi: 'R' } }, { t: 2.3, siapa: 'Dafa', bawa: null, klip: null }, { t: 2.3, siapa: 'Farel', bawa: 'bukuKepingFarel', raih: null, klip: 'pamer' }] },
  { siapa: 'Farel', teks: 'Buat aku? Beneran?', jeda: 0.3, kamera: { dari: b3(2.25, 1.35, 1.5), ke: b3(2.12, 1.32, 1.4), lihat: 'Farel', naik: -0.1, fov: 38, lama: 3 }, isyarat: [{ siapa: 'Farel', klip: 'lindungi', lihat: 'Dafa', mood: 'kaget' }, { t: 1, siapa: 'Farel', mood: 'senang' }, { siapa: 'Dafa', klip: 'angguk', lihat: 'Farel' }] },
  ...akhir,
  // semuanya masuk tas dan saku sebelum mereka jalan
  { lama: 1.1, kamera: { dari: b3(1, 1.35, 2.9), ke: b3(0.95, 1.38, 3), lihat: b3(1.25, 0.76, 0.27), fov: 42, lama: 1.2, geser: 0.5 }, isyarat: [{ siapa: 'Farel', bawa: null, bawaKiri: null, klip: null, lihat: 'Dafa', mood: 'senang' }, { siapa: 'Dafa', bawa: null, bawaKiri: null, klip: 'angguk', mood: 'senang', lihat: 'Farel' }] },
];

// ---------- adegan yang diputar di tempat mereka bertemu ----------
/** Dafa menghampiri Farel. Kameranya di sisi yang lapang, mengikuti tempat mereka berdiri. */
export function bertemuDafa(f: P2, d: P2, jadi: (k: { F: P2; D: P2; wajah: (siapa: 'Farel' | 'Dafa') => Kamera; berdua: Kamera; dekat: Kamera }) => Pick<Lakon, 'babak' | 'cabang'>): Lakon {
  const l = Math.hypot(d.x - f.x, d.z - f.z) || 1, ux = (d.x - f.x) / l, uz = (d.z - f.z) / l, D = { x: f.x + ux * 0.88, z: f.z + uz * 0.88 }, titik = (maju: number, s: number, y: number): P3 => { const x = f.x + ux * maju + uz * s, z = f.z + uz * maju - ux * s; return [x, walkHeight(x, z) + y, z]; };
  const tertutup = (s: number) => [0.6, 1.2, 1.8, 2.4, 3].filter((k) => { const [x, y, z] = titik(0.44, s * k, 1.3); return pointBlocked(x, y, z, 0.15); }).length, s = tertutup(1) <= tertutup(-1) ? 1 : -1;
  const wajah = (siapa: 'Farel' | 'Dafa'): Kamera => (siapa === 'Farel' ? { dari: titik(1.5, s * 0.85, 1.35), ke: titik(1.4, s * 0.78, 1.33), lihat: 'Farel', naik: -0.1, fov: 38, lama: 5 } : { dari: titik(-0.6, s * 0.85, 1.35), ke: titik(-0.5, s * 0.78, 1.33), lihat: 'Dafa', naik: -0.1, fov: 38, lama: 5 });
  return { farel: { hadap: D }, pemeran: { Dafa: { x: d.x, z: d.z, yaw: Math.atan2(-ux, -uz) } }, awal: [{ siapa: 'Farel', lihat: 'Dafa' }], ...jadi({ F: f, D, wajah, berdua: { dari: titik(0.44, s * 2.7, 1.45), ke: titik(0.44, s * 2.45, 1.4), lihat: titik(0.44, 0, 0.9), fov: 42, lama: 5, geser: 0.8 }, dekat: { dari: titik(0.4, s * 1.85, 1.3), ke: titik(0.44, s * 1.65, 1.25), lihat: titik(0.44, 0, 0.76), fov: 38, lama: 4 } }) };
}
export const tanyaEmas = (f: P2, d: P2) => bertemuDafa(f, d, ({ F, D, wajah, berdua, dekat }) => ({
  babak: [
    { siapa: 'Dafa', teks: 'Rel, halaman yang emas masih kosong. Kamu beneran nggak lihat?', jeda: 0.3, kamera: berdua, isyarat: [{ siapa: 'Dafa', ke: D, laju: 1.7, hadap: F, lihat: 'Farel', mood: 'sedih' }, { t: 1.8, siapa: 'Dafa', bawaKiri: 'bukuKepingKosong', klip: 'angkatBuku' }] },
    { pilih: true, kamera: wajah('Farel'), isyarat: [{ siapa: 'Farel', klip: 'garuk', mood: 'malu', lihat: 'Dafa' }], tunggu: [{ siapa: 'Dafa', klip: 'angkatBahu' }] },
  ],
  cabang: {
    mengaku: [
      { siapa: 'Farel', teks: 'Daf... yang emas ada di aku. Maaf.', jeda: 0.4, kamera: wajah('Farel'), isyarat: [{ siapa: 'Farel', klip: 'tunduk', mood: 'malu' }, { siapa: 'Dafa', klip: null, lihat: 'Farel' }] },
      { lama: 2.8, kamera: dekat, isyarat: [{ siapa: 'Farel', klip: null, bawa: 'kepingEmas' }, { t: 0.3, siapa: 'Farel', klip: 'beri' }, { t: 0.6, siapa: 'Dafa', klip: 'terima', mood: 'kaget', sambut: { dari: 'Farel', sisi: 'R' } }, { t: 1.4, siapa: 'Farel', bawa: null, klip: null }, { t: 1.4, siapa: 'Dafa', bawa: 'kepingEmas', raih: null, klip: null }, { t: 2.1, siapa: 'Dafa', bawa: null, bawaKiri: 'bukuKepingBuka' }] },
      { siapa: 'Dafa', teks: 'Kukira hilang beneran. Makasih udah jujur.', jeda: 0.5, kamera: wajah('Dafa'), isyarat: [{ siapa: 'Dafa', bawaKiri: 'bukuKeping', klip: 'angguk', mood: 'senang', lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Dafa', mood: 'biasa' }] },
    ],
    diam: [
      { siapa: 'Farel', teks: 'Nggak lihat, Daf.', jeda: 0.3, kamera: wajah('Farel'), isyarat: [{ siapa: 'Farel', klip: 'geleng', mood: 'biasa', lihat: null }] },
      { siapa: 'Dafa', teks: 'Oh. Ya udah, nanti kucari lagi.', jeda: 0.6, kamera: wajah('Dafa'), isyarat: [{ siapa: 'Dafa', bawaKiri: 'bukuKeping', klip: 'lesu', mood: 'sedih' }, { t: 1.6, siapa: 'Farel', klip: 'tunduk', mood: 'malu' }] },
    ],
  },
}));
export const gacoBesiDafa = (f: P2, d: P2) => bertemuDafa(f, d, ({ F, D, wajah, berdua, dekat }) => ({
  babak: [
    { siapa: 'Dafa', teks: 'Dua puluh? Lengkap semua?', jeda: 0.3, kamera: berdua, isyarat: [{ siapa: 'Dafa', ke: D, laju: 1.9, hadap: F, lihat: 'Farel', mood: 'kaget' }, { siapa: 'Farel', bawaKiri: 'bukuKepingFarel', klip: 'angkatBuku', mood: 'senang' }] },
    { siapa: 'Dafa', teks: 'Nih, gaco besi. Kamu yang pantas pegang.', jeda: 0.3, kamera: dekat, isyarat: [{ siapa: 'Dafa', bawa: 'gacoBesi', klip: 'beri', mood: 'senang' }, { siapa: 'Farel', bawaKiri: null, klip: null }, { t: 1, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Dafa', sisi: 'R' } }, { t: 1.8, siapa: 'Dafa', bawa: null, klip: null }, { t: 1.8, siapa: 'Farel', bawa: 'gacoBesi', raih: null, klip: null }] },
    { siapa: 'Farel', teks: 'Berat banget!', jeda: 0.6, kamera: wajah('Farel'), isyarat: [{ siapa: 'Farel', klip: 'pamer', mood: 'senang' }, { siapa: 'Dafa', klip: 'angguk', lihat: 'Farel' }, { t: 1.6, siapa: 'Farel', bawa: null, klip: null, lihat: 'Dafa' }] },
  ],
}));

export const KEPING_LAKON: Record<string, Lakon> = {
  dafaPanik: {
    farel: { di: TUNGGU, hadap: DAFA_LARI }, langsung: true, tinggal: ['Dafa'], pemeran: { Dafa: DAFA.datang }, awal: [{ siapa: 'Dafa', mood: 'kaget' }, { siapa: 'Farel', lihat: 'Dafa' }],
    babak: [
      { siapa: 'Dafa', teks: 'Rel! Kamu lihat buku keping gambarku nggak?', jeda: 0.3, kamera: { dari: w3(-0.05, 1.5, 3.5), ke: w3(0.1, 1.45, 3.6), lihat: w3(2.5, 0.85, 5.2), fov: 44, lama: 4.5 },
        isyarat: [{ siapa: 'Dafa', ke: DAFA_SAMPAI, laju: 4.6, hadap: TUNGGU, lihat: 'Farel' }, { t: 0.5, siapa: 'Farel', mood: 'kaget' }, { t: 1.9, siapa: 'Dafa', klip: 'terengah' }] },
      { siapa: 'Dafa', teks: 'Tasku kebuka. Pasti jatuh di jalan.', jeda: 0.3, kamera: { dari: w3(4.25, 1.4, 5.1), ke: w3(4.1, 1.35, 5), lihat: w3(2.25, 0.84, 4.3), fov: 42, lama: 4 },
        isyarat: [{ siapa: 'Dafa', klip: 'tunjukBelakang', mood: 'sedih', lihat: 'Farel' }, { t: 1.9, siapa: 'Dafa', klip: 'murung' }] },
      { siapa: 'Farel', teks: 'Tenang. Kita cari bareng.', jeda: 0.3, kamera: { dari: w3(3.2, 1.3, 4.2), ke: w3(3.05, 1.28, 4.15), lihat: 'Farel', naik: -0.1, fov: 38, lama: 3.5 }, isyarat: [{ siapa: 'Farel', klip: 'bicaraA', mood: 'biasa' }, { t: 1.2, siapa: 'Farel', klip: 'angguk' }] },
      { siapa: 'Dafa', teks: 'Tadi aku lewat gang ini. Ayo!', jeda: 0.1, kamera: { dari: w3(0.05, 1.55, 3.7), ke: w3(0.2, 1.55, 3.8), lihat: w3(2.7, 0.8, 5), fov: 44, lama: 3.2 }, isyarat: [{ siapa: 'Dafa', klip: 'tunjuk', mood: 'biasa', hadap: DAFA.satu }, { t: 1.3, siapa: 'Dafa', klip: null, ke: DAFA.satu, laju: 3.2 }, { t: 1, siapa: 'Farel', klip: null, hadap: DAFA.satu }] },
    ],
  },
  bukuKeping: {
    farel: { di: MULAI, hadap: b(7, 0) }, tinggal: ['Dafa'], pemeran: { Dafa: DAFA.lapangan }, awal: [{ siapa: 'Farel', lihat: 'Dafa' }],
    babak: [
      { siapa: 'Dafa', teks: 'Kamu sebelah situ, aku sebelah sini.', jeda: 0.2, kamera: { dari: b3(1.2, 1.7, -3.6), ke: b3(1.35, 1.65, -3.4), lihat: b3(4.9, 0.8, -1.4), fov: 46, lama: 4, geser: 0.8 }, isyarat: [{ siapa: 'Dafa', klip: 'tunjuk', hadap: MULAI, lihat: 'Farel' }, { t: 1.5, siapa: 'Dafa', klip: null, lihat: null, ke: SANA, laju: 2.6 }] },
      { sampai: true, kamera: { dari: b3(-1.7, 0.85, 1.1), ke: b3(-1.5, 0.8, 0.95), lihat: b3(0.1, 0.25, -0.1), fov: 44, lama: 4 }, isyarat: [{ siapa: 'Farel', ke: DI_BUKU, laju: 1.5, hadap: B, lihat: b3(0, 0, 0) }] },
      { siapa: 'Farel', teks: 'Wah... yang emas.', lama: 2.9, jeda: 0.4, kamera: { dari: b3(-0.34, 0.66, 0.34), ke: b3(-0.24, 0.5, 0.26), lihat: b3(0.03, 0.03, 0), fov: 42, fovKe: 34, lama: 3.2 }, isyarat: [{ siapa: 'Farel', klip: 'jongkok', mood: 'kaget', hadap: B }] },
      { pilih: true, kamera: { dari: b3(-0.95, 0.62, 0.75), ke: b3(-0.85, 0.6, 0.68), lihat: b3(0.16, 0.4, 0), fov: 42, lama: 8 }, isyarat: [{ siapa: 'Farel', mood: 'biasa' }], tunggu: [{ siapa: 'Farel', lihat: 'Dafa' }] },
    ],
    cabang: {
      kembalikan: [angkat, ...serah('bukuKepingBuka'),
        { siapa: 'Dafa', teks: 'Lengkap! Makasih, Rel!', lama: 3.4, jeda: 0.3, kamera: periksa, isyarat: [{ t: 1.3, siapa: 'Dafa', mood: 'senang' }, { t: 2, siapa: 'Dafa', lihat: 'Farel' }] },
        ...bukuKedua([{ siapa: 'Dafa', teks: 'Yang ini jarang ada. Ambil, buat kamu.', jeda: 0.7, kamera: { dari: b3(1.1, 1.2, 2.3), ke: b3(1.13, 1.16, 2.1), lihat: b3(1.25, 0.76, 0.27), fov: 38, lama: 4.5 }, isyarat: [{ siapa: 'Farel', bawa: null, bawaKiri: 'bukuKepingFarel', klip: null }, { siapa: 'Dafa', bawa: 'kepingLangka', klip: 'beri' }, { t: 1.3, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Dafa', sisi: 'R' } }, { t: 2, siapa: 'Dafa', bawa: null, klip: null }, { t: 2, siapa: 'Farel', bawa: 'kepingLangka', raih: null, klip: 'pamer', mood: 'senang' }] }])],
      simpan: [
        { lama: 2.9, kamera: { dari: b3(-0.5, 0.72, 0.5), ke: b3(-0.42, 0.7, 0.46), lihat: b3(0.12, 0.2, -0.04), fov: 44, lama: 3 }, acara: [[0.85, 'bukuKepingEmas']],
          isyarat: [{ siapa: 'Farel', klip: 'pungut', lihat: b3(0, 0, 0), raih: () => b3(0.07, 0.06, -0.03) }, { t: 0.85, siapa: 'Farel', bawa: 'kepingEmas', raih: () => b3(0.07, 0.06, -0.03), dari: b3(0.03, 0.04, -0.03) }, { t: 1.15, siapa: 'Farel', raih: () => b3(0.09, 0.3, -0.06), lihat: b3(0.09, 0.34, -0.06) }, { t: 1.75, siapa: 'Farel', raih: () => b3(0.28, 0.24, -0.2), lihat: 'Dafa', mood: 'malu' }, { t: 2.5, siapa: 'Farel', bawa: null, raih: null }] },
        angkat,
        ...serah('bukuKepingKosong'),
        { siapa: 'Dafa', teks: 'Lho... yang emas kok nggak ada, ya?', lama: 3.4, jeda: 0.3, kamera: periksa, isyarat: [{ t: 0.6, siapa: 'Dafa', mood: 'kaget' }, { t: 1.7, siapa: 'Dafa', mood: 'sedih' }, { t: 2.3, siapa: 'Dafa', lihat: 'Farel' }, { t: 1.4, siapa: 'Farel', lihat: null, mood: 'malu' }] },
        { siapa: 'Farel', teks: 'Mungkin jatuhnya di tempat lain.', jeda: 0.4, kamera: { dari: b3(2.25, 1.35, 1.5), ke: b3(2.15, 1.32, 1.42), lihat: 'Farel', naik: -0.1, fov: 38, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'garuk', mood: 'malu', lihat: null }] },
        { siapa: 'Dafa', teks: 'Ya udah. Yang penting bukunya ketemu.', jeda: 0.3, kamera: periksa, isyarat: [{ siapa: 'Dafa', klip: 'angguk', mood: 'biasa', lihat: 'Farel', bawa: 'bukuKeping', raih: null, raihKiri: null }] },
        ...bukuKedua([])],
    },
  },
};
