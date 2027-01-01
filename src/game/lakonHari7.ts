import { TEMPAT, diTapak } from '../world/layout';
import { WARGA } from '../actors/warga';
import type { Tempat } from './tokoh';
import { BUKU } from './lakonHari2';
import type { Babak, Isyarat, Kamera, Lakon, P3 } from './sutradara';
import { DALAM, H, IKAN, RANGGA_LIHAT, RANGGA_PERGI, RANGGA_KABUR, SANDAL, TERAS, dt } from './tejoAturan';

// Hari 7: nama terakhir di buku utang, jemuran yang terbang, lima belas ribu, dan sandal di undakan. Makan malamnya di malamHari7.ts.

// ---------- warung ---------- (tinggi dihitung dari tanah)
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, y, p.z]; };
const TULIS = dw(0.62, 0.45), BELI = dw(0.7, 1.78), HALAMAN = BUKU.tinggi + 0.05, DI_BUKU = w3(0.64, 1.1, 0.95), LUAR = w3(2.9, 1.1, 5);
/** Jari Mbah turun pelan ke baris terakhir. */
const jari = (t: number): P3 => w3(0.6 + 0.05 * Math.min(1, t / 2), HALAMAN, 0.89 + 0.05 * Math.min(1, t / 2));
/** Telunjuknya menutupi angkanya, lalu perlahan bergeser. */
const tutup = (t: number): P3 => { const k = Math.max(0, Math.min(1, (t - 1.7) / 0.9)); return w3(0.69 - 0.13 * k * k * (3 - 2 * k), HALAMAN - 0.005 + 0.02 * Math.sin(Math.PI * k), 0.94 + 0.04 * k); };

// ---------- rumah di gang tembus ----------
const t3 = (u: number, y: number, v: number): P3 => { const p = dt(u, v); return [p.x, y, p.z]; };
const EMBER_LIHAT = t3(1.45, 0.45, 2.92), BERAS = t3(-0.2, 0.6, 1.2), LEPAS = dt(SANDAL.farel.u, SANDAL.farel.v), DEPAN_BANGKU = dt(-1.44, 2.27), PANGKU = (t = 0): P3 => t3(-1.44 + Math.sin(t) * 0.002, 0.9, 2.1), /** Tangan kanan dan kiri di tepi buku di pangkuannya. */ KANAN = (t = 0): P3 => t3(-1.515 + Math.sin(t) * 0.002, 0.9, 2.1), KIRI = (t = 0): P3 => t3(-1.365 + Math.sin(t) * 0.002, 0.9, 2.1);
const PINTU: Tempat = { ...dt(-0.12, 2.3), yaw: H.rot }, OBROL = dt(-0.35, 2.75), JALUR_MASUK = dt(-0.08, 1.7), TEPI = dt(0.3, 3.25), IBU_TEPI = dt(-0.32, 2.72);
const wajahFarel: Kamera = { dari: t3(-0.72, 1.18, 3.75), ke: t3(-0.8, 1.16, 3.6), lihat: 'Farel', naik: -0.1, fov: 36, lama: 6 }, wajahIbu: Kamera = { dari: t3(-2.75, 1.42, 3.5), ke: t3(-2.6, 1.4, 3.42), lihat: 'Bu Tejo', naik: -0.16, fov: 34, lama: 6 };
const berdua: Kamera = { dari: t3(0.55, 1.5, 5.6), ke: t3(0.35, 1.46, 5.3), lihat: t3(-0.95, 1.05, 2.3), fov: 38, lama: 6 };
/** Kakinya keluar dari sandal di depan undakan, lalu ia naik. */
const LEPAS_ALAS: Isyarat[] = [{ siapa: 'Farel', ke: LEPAS, laju: 1.6, hadap: dt(0.1, 1) }];

/** Sesudah buku, pintu, dan bangkunya: pamit, lalu sandal beda warna. Sama untuk semua jawaban. */
const pamit = (): Babak[] => [
  { lama: 3.9, acara: [[0.5, 'tejoBangun']], kamera: { dari: t3(2.3, 1.35, 5.3), ke: t3(2.1, 1.3, 5), lihat: t3(-0.5, 1, 2.6), fov: 40, lama: 4 },
    isyarat: [{ siapa: 'Farel', raih: null, raihKiri: null, klip: null, bawa: null, bawaKiri: 'bukuUtang', lihat: 'Bu Tejo' }, { siapa: 'Bu Tejo', raih: null, klip: null, lihat: 'Farel' }, { t: 0.3, siapa: 'Rangga Jeriken', ke: RANGGA_LIHAT, laju: 1.35 }, /* Bu Tejo mundur dulu ke depan pintu, supaya Farel bisa lewat */ { t: 0.3, siapa: 'Bu Tejo', ke: dt(-0.05, 2.05), laju: 1, hadap: TEPI }, { t: 1.6, siapa: 'Farel', ke: TEPI, laju: 1.3, hadap: dt(0.3, 6) }, { t: 2.9, siapa: 'Bu Tejo', ke: IBU_TEPI, laju: 0.9, hadap: TEPI }] },
  { siapa: 'Bu Tejo', teks: 'Tolong, ya... jangan cerita ke anak-anak. Anak Ibu gampang malu.', jeda: 0.7, kamera: { dari: t3(-1.6, 1.25, 4.95), ke: t3(-1.5, 1.24, 4.8), lihat: t3(-0.05, 1.1, 3), fov: 40, lama: 6 },
    isyarat: [{ siapa: 'Bu Tejo', hadap: TEPI, klip: 'merendah', tepuk: 'Farel', mood: 'sedih' }, { t: 0.35, siapa: 'Farel', hadap: IBU_TEPI, lihat: 'Bu Tejo' }, { t: 3.4, siapa: 'Bu Tejo', tepuk: null }] },
  { lama: 3.6, acara: [[2.1, 'tejoSandalKanan']], kamera: { dari: t3(-1.05, 0.34, 5.15), ke: t3(-0.85, 0.3, 4.95), lihat: t3(0.06, 0.12, 4.08), fov: 34, lama: 4 },
    isyarat: [{ siapa: 'Bu Tejo', klip: null }, { siapa: 'Farel', ke: LEPAS, laju: 1.1, hadap: dt(0.1, 1), lihat: null }, { t: 1.8, siapa: 'Farel', klip: 'angguk', lihat: t3(0.3, 0, 4) }, { t: 2.9, siapa: 'Farel', lihat: t3(SANDAL.rangga.u, 0.05, SANDAL.rangga.v) }] },
  { siapa: 'Farel', teks: 'Tunggu... itu kan sandalnya Rangga.', jeda: 0.6, kamera: { dari: t3(-0.75, 0.92, 2.95), ke: t3(-0.7, 0.92, 3.02), lihat: 'Farel', naik: -0.08, fov: 42, lama: 4 },
    isyarat: [{ siapa: 'Farel', klip: null, mood: 'kaget', lihat: t3(SANDAL.rangga.u, 0.05, SANDAL.rangga.v) }, { siapa: 'Bu Tejo', ke: PINTU, laju: 1, hadap: dt(0, 6), lihat: null }, { siapa: 'Rangga Jeriken', hadap: dt(0, 3.5), klip: null, lihat: 'Farel' }] },
  // yang punya sandal berdiri di tepi jalan, tanpa alas kaki
  { lama: 2.3, kamera: { dari: t3(-3.2, 1.15, 8.4), ke: t3(-3.3, 1.15, 8.6), lihat: t3(-4.8, 0.72, 10.9), fov: 44, lama: 3 }, isyarat: [{ siapa: 'Rangga Jeriken', bawaKiri: 'jeriken', klip: 'jinjing', mood: 'kaget', lihat: 'Farel' }] },
  { lama: 3.6, kamera: { dari: t3(-5.8, 1.62, 13.6), ke: t3(-5.7, 1.6, 13.3), lihat: t3(-2.2, 0.95, 6.5), fov: 40, lama: 4 },
    isyarat: [{ siapa: 'Rangga Jeriken', bawaKiri: 'jeriken', klip: 'jinjing', mood: 'kaget', lihat: 'Farel' }, { siapa: 'Farel', klip: null, lihat: t3(SANDAL.rangga.u, 0.05, SANDAL.rangga.v) }, { t: 1.5, siapa: 'Rangga Jeriken', klip: 'merendah' }, { t: 2.4, siapa: 'Rangga Jeriken', mood: 'malu', lihat: t3(0, 1.1, 1.3) }] },
  // ketahuan nyeker: ia lari pulang menyusuri jalan, dan masih berlari sesudah adegannya selesai
  { lama: 2.3, kamera: { dari: t3(1.1, 1.5, 3.1), ke: t3(1, 1.5, 3.3), lihat: 'Rangga Jeriken', naik: -0.25, fov: 40, fovKe: 34, lama: 2.3 },
    isyarat: [{ siapa: 'Rangga Jeriken', klip: null, lihat: null, ke: RANGGA_KABUR, laju: 4.8 }, { t: 0.2, siapa: 'Farel', klip: null, mood: 'kaget', hadap: dt(-6, 15), lihat: 'Rangga Jeriken' }] },
  { lama: 3.4, acara: [[0.6, 'tejoSandalKiri']], kamera: { dari: t3(3.1, 1.4, 6.2), ke: t3(3.3, 1.45, 6.4), lihat: t3(-0.1, 0.85, 4.2), lihatKe: t3(-0.7, 0.85, 5.6), fov: 42, lama: 3.4 },
    isyarat: [{ siapa: 'Farel', klip: 'pakaiSandal', mood: 'biasa' }, { t: 1, siapa: 'Farel', bawaKiri: null, klip: null, lihat: null, ke: dt(-1, 6.3), laju: 1.4, hadap: dt(-6, 6.9) }] },
];
const CABANG: Record<string, Babak[]> = {
  kelonggaran: [
    { siapa: 'Farel', teks: 'Nggak usah sekarang, Bu. Nanti aku yang ngomong ke Mbah.', jeda: 0.2, kamera: wajahFarel, isyarat: [{ siapa: 'Farel', raih: null, raihKiri: null, bawa: 'bukuUtang', klip: 'lindungi', lihat: 'Bu Tejo' }] },
    { lama: 2.4, kamera: { ...wajahIbu, lama: 7 }, isyarat: [{ siapa: 'Bu Tejo', klip: 'tutupMulut', mood: 'sedih', lihat: PANGKU() }, { t: 1.8, siapa: 'Bu Tejo', lihat: 'Farel' }] },
    { siapa: 'Bu Tejo', teks: 'Makasih, Nak. Bilang ke Mbah, pasti Ibu cicil.', jeda: 0.5, isyarat: [{ siapa: 'Bu Tejo', klip: null, mood: 'biasa', lihat: 'Farel' }] }, ...pamit(),
  ],
  lunas: [
    { lama: 2.7, kamera: { dari: t3(-2.5, 1.6, 4), ke: t3(-2.4, 1.56, 3.85), lihat: t3(-1.3, 0.98, 2.2), fov: 36, lama: 4 },
      isyarat: [{ siapa: 'Farel', bawaKiri: 'bukuTerbuka', raihKiri: KIRI, bawa: 'pulpen', raih: (t) => t3(-1.52 + 0.1 * Math.max(0, Math.min(1, (t - 1.2) / 0.8)), 0.945, 2.12), lihat: PANGKU(), klip: 'tunduk' }, { t: 1.1, siapa: 'Bu Tejo', klip: 'merendah', raih: () => t3(-1.02, 1.02, 2.5), lihat: PANGKU(), mood: 'kaget' }, { t: 2.3, siapa: 'Bu Tejo', raih: null, klip: null }] },
    { siapa: 'Farel', teks: 'Aku tulis lunas aja, Bu. Biar aku yang urus.', jeda: 0.3, kamera: wajahFarel, isyarat: [{ siapa: 'Farel', raih: null, bawa: null, klip: null, lihat: 'Bu Tejo' }] },
    { siapa: 'Bu Tejo', teks: 'Lunas? Jangan, Nak... nanti kamu yang kena marah.', jeda: 0.5, kamera: wajahIbu, isyarat: [{ siapa: 'Bu Tejo', mood: 'sedih', lihat: 'Farel' }] }, ...pamit(),
  ],
  tagih: [
    { siapa: 'Farel', teks: 'Maaf, Bu. Kata Mbah harus dibayar.', jeda: 0.4, kamera: wajahFarel, isyarat: [{ siapa: 'Farel', bawa: null, raih: null, bawaKiri: 'bukuUtang', raihKiri: KIRI, lihat: 'Bu Tejo', mood: 'malu' }] },
    // masuk mengambil uangnya; yang terlihat cuma pintunya
    { lama: 6.2, kamera: { ...berdua, lama: 7 }, isyarat: [{ siapa: 'Bu Tejo', lihat: null, klip: 'angguk', mood: 'sedih' }, { t: 0.8, siapa: 'Bu Tejo', ke: JALUR_MASUK, laju: 1.1 }, { t: 1.9, siapa: 'Bu Tejo', ke: DALAM, laju: 1.1 }, { t: 1.5, siapa: 'Farel', lihat: BERAS }, { t: 3.4, siapa: 'Farel', lihat: PANGKU() }, { t: 4, siapa: 'Bu Tejo', bawa: 'tujuhRibu', ke: PINTU, laju: 1.1 }, { t: 5.2, siapa: 'Bu Tejo', ke: dt(-0.78, 2.72), laju: 1.1, hadap: DEPAN_BANGKU }, { t: 5, siapa: 'Farel', lihat: 'Bu Tejo' }] },
    { siapa: 'Bu Tejo', teks: 'Ini... tinggal ini. Ambil aja.', jeda: 1, kamera: { dari: t3(-2.75, 1.5, 4.0), ke: t3(-2.6, 1.46, 3.85), lihat: t3(-1.05, 1.08, 2.45), fov: 40, lama: 5 },
      isyarat: [{ siapa: 'Bu Tejo', hadap: DEPAN_BANGKU, klip: 'merendah', bawa: 'tujuhRibu', raih: () => t3(-1.36, 1.0, 2.36), lihat: PANGKU() }, { t: 1.5, siapa: 'Farel', raih: () => t3(-1.4, 0.99, 2.34), lihat: PANGKU() }, { t: 2.2, siapa: 'Farel', bawa: 'tujuhRibu' }, { t: 2.21, siapa: 'Bu Tejo', bawa: null }, { t: 2.6, siapa: 'Bu Tejo', raih: null, klip: null, lihat: null }] }, ...pamit(),
  ],
};
/** Dari sini sama, entah Bu Tejo baru keluar atau sudah di teras karena ikut memungut. */
const DUDUK: Babak[] = [
  { siapa: 'Bu Tejo', teks: 'Eh... cucunya Mbah, ya? Duduk dulu, Nak. Maaf, berantakan.', jeda: 0.2, kamera: { dari: t3(0.95, 1.4, 4.9), ke: t3(0.85, 1.4, 4.75), lihat: 'Bu Tejo', naik: -0.14, fov: 36, lama: 5 }, isyarat: [{ siapa: 'Bu Tejo', lihat: 'Farel' }, { t: 2, siapa: 'Bu Tejo', klip: 'bicaraC', lihat: t3(-1.8, 0.8, 1.7) }] },
  { lama: 5.4, acara: [[1.75, 'tejoLepasSandal'], [4.05, 'tejoDuduk']], kamera: { dari: t3(1.5, 1.7, 6.3), ke: t3(0.75, 1.55, 5.75), lihat: t3(-0.3, 0.8, 3.1), lihatKe: t3(-0.95, 1, 2.3), fov: 42, fovKe: 38, lama: 5.4 },
    isyarat: [...LEPAS_ALAS, { t: 1.2, siapa: 'Farel', klip: 'pakaiSandal' }, { t: 2.05, siapa: 'Farel', ke: DEPAN_BANGKU, laju: 1.35, hadap: dt(-1.44, 6) }, { t: 0.6, siapa: 'Bu Tejo', klip: 'lapTangan', lihat: 'Farel' }, { t: 3.3, siapa: 'Bu Tejo', ke: OBROL, laju: 0.9, hadap: DEPAN_BANGKU }, { t: 4.6, siapa: 'Farel', lihat: 'Bu Tejo' }] },
  { lama: 1.9, kamera: berdua, isyarat: [{ siapa: 'Bu Tejo', hadap: DEPAN_BANGKU }, { t: 0.2, siapa: 'Farel', bawa: 'bukuUtang', raih: KANAN, raihKiri: KIRI, lihat: PANGKU() }, { t: 1.1, siapa: 'Bu Tejo', klip: null, lihat: PANGKU() }] },
  { siapa: 'Bu Tejo', teks: 'Lima belas ribu, ya. Ibu ingat, kok. Ibu nggak lupa.', jeda: 0.5, kamera: { dari: t3(-3.3, 1.6, 2.8), ke: t3(-3.15, 1.56, 2.8), lihat: t3(-0.75, 1.05, 2.4), fov: 38, lama: 6 }, isyarat: [{ siapa: 'Bu Tejo', lihat: 'Farel', mood: 'malu' }, { t: 0.4, siapa: 'Farel', lihat: 'Bu Tejo' }] },
  // dari belakang bahunya ke dalam rumah: berasnya tinggal selapis
  { siapa: 'Bu Tejo', teks: 'Cucian lagi sepi. Orang-orang sekarang nyuci sendiri.', jeda: 0.7, kamera: wajahIbu, isyarat: [{ siapa: 'Bu Tejo', lihat: 'Farel', mood: 'sedih' }, { t: 1.7, siapa: 'Bu Tejo', lihat: BERAS }] },
  { lama: 2.6, kamera: { dari: t3(0.22, 1.42, 3.95), ke: t3(0.12, 1.3, 3.55), lihat: t3(-0.12, 0.95, 1.2), lihatKe: BERAS, fov: 40, fovKe: 34, lama: 3 }, isyarat: [{ siapa: ['Bu Tejo', 'Farel'], lihat: BERAS }] },
  { lama: 1.8, kamera: { ...wajahFarel, lama: 9 }, isyarat: [{ siapa: 'Farel', lihat: PANGKU(), mood: 'sedih' }, { t: 1, siapa: 'Farel', lihat: BERAS }, { siapa: 'Bu Tejo', lihat: null }] },
  { pilih: true, isyarat: [{ siapa: 'Farel', lihat: PANGKU() }, { siapa: 'Bu Tejo', lihat: 'Farel' }], tunggu: [{ siapa: 'Farel', lihat: BERAS }] },
];
const DI_RUMAH = { farel: { hadap: dt(0, 1.5), diam: true }, tamu: { 'Rangga Jeriken': { look: { ...WARGA.rangga, nyeker: true }, di: RANGGA_PERGI, yaw: H.rot + Math.PI } }, tinggal: ['Bu Tejo', 'Rangga Jeriken'], cabang: CABANG } satisfies Omit<Lakon, 'babak' | 'pemeran'>;
const TERIMA_KASIH: Partial<Babak> = { siapa: 'Bu Tejo', teks: 'Jemurannya... makasih ya, Nak.', jeda: 0.3 };

/** Farel meninggalkan ikan di tepi teras. `taruh` = ikannya sudah lepas dari tangannya. */
export const taruhIkan = (taruh: () => void): Lakon => ({
  farel: { di: dt(IKAN.u, IKAN.v + 0.72), hadap: dt(IKAN.u, IKAN.v) }, pemeran: {},
  babak: [{ lama: 2.5, benda: [[1.1, taruh]], kamera: { dari: t3(IKAN.u - 1.5, 1.15, IKAN.v + 1.7), ke: t3(IKAN.u - 1.4, 1.1, IKAN.v + 1.55), lihat: t3(IKAN.u, 0.55, IKAN.v + 0.35), fov: 42, lama: 3 },
    isyarat: [{ t: 0.3, siapa: 'Farel', klip: 'merendah', lihat: t3(IKAN.u, 0.32, IKAN.v), raih: () => t3(IKAN.u, 0.4, IKAN.v + 0.05) }, { t: 1.5, siapa: 'Farel', raih: null, klip: null }] }],
});
export const HARI7: Record<string, Lakon> = {
  /** A. Nama terakhir: Mbah lebih lama diam dari biasanya. */
  namaTerakhir: {
    farel: { di: BELI, hadap: TULIS }, pemeran: { Mbah: { ...TULIS, yaw: W.rot } }, tembus: true, awal: [{ siapa: 'Mbah', raih: jari, lihat: DI_BUKU }, { siapa: 'Farel', lihat: DI_BUKU }],
    babak: [
      { lama: 3.6, acara: [[0, 'bukuBuka']], kamera: { dari: w3(-0.75, 1.85, -0.55), ke: w3(-0.55, 1.8, -0.5), lihat: w3(0.66, 1.2, 1.1), fov: 46, lama: 9 }, isyarat: [{ t: 1.4, siapa: 'Farel', lihat: 'Mbah' }, { t: 2.6, siapa: 'Mbah', mood: 'sedih' }] },
      { siapa: 'Mbah', teks: 'Yang terakhir... Bu Tejo. Lima belas ribu.', jeda: 0.3, kamera: { dari: w3(0.18, 1.5, 2.25), ke: w3(0.24, 1.48, 2.1), lihat: w3(0.64, 1.38, 0.5), fov: 36, lama: 5 }, isyarat: [{ t: 2.4, siapa: 'Farel', lihat: DI_BUKU }] },
      { lama: 3.5, kamera: { dari: w3(1.0, 1.62, 0.5), ke: w3(0.94, 1.54, 0.56), lihat: DI_BUKU, fov: 34, fovKe: 31, lama: 4 }, isyarat: [{ siapa: 'Mbah', raih: tutup, lihat: DI_BUKU }] },
      { siapa: 'Mbah', teks: 'Rumahnya di gang tembus. Kamu lihat dulu orangnya, baru bukunya.', jeda: 0.5, acara: [[0, 'bukuHilang']], kamera: { dari: w3(-0.75, 2.05, 2.05), ke: w3(-0.65, 1.95, 2.0), lihat: w3(0.72, 1.2, 1.14), fov: 47, lama: 6 },
        isyarat: [{ siapa: 'Mbah', raih: null, bawa: 'bukuUtang', klip: 'beri', lihat: 'Farel', mood: 'biasa' }, { siapa: 'Farel', lihat: 'Mbah' }, { t: 0.4, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mbah', sisi: 'R' } }, { t: 1, siapa: 'Farel', bawa: 'bukuUtang' }, { t: 1.01, siapa: 'Mbah', bawa: null }, { t: 1.4, siapa: ['Mbah', 'Farel'], klip: null }] },
      { lama: 2.4, kamera: { dari: w3(2.3, 1.55, 2.5), ke: w3(4.2, 1.8, 6.2), lihat: w3(0.9, 1, 1.7), lihatKe: w3(1.9, 1, 2.9), fov: 44, lama: 2.6 },
        isyarat: [{ siapa: 'Farel', klip: 'angguk' }, { t: 0.7, siapa: 'Farel', bawa: null }, { t: 1.1, siapa: 'Farel', hadap: dw(2.9, 5), lihat: LUAR }, { t: 1.2, siapa: 'Mbah', lihat: 'Farel' }] },
    ],
  },
  /** Mengetuk pintunya, tidak ada yang menjawab, lalu anginnya datang. Langsung disambung memungut jemuran. */
  ketukPintu: {
    farel: { di: LEPAS, hadap: dt(0.1, 1) }, pemeran: {},
    babak: [
      { lama: 3.1, acara: [[1.7, 'tejoLepasSandal']], kamera: { dari: t3(1.75, 1.45, 6.25), ke: t3(1.5, 1.42, 5.75), lihat: t3(0, 0.95, 2.6), fov: 50, lama: 5 }, isyarat: [{ t: 1.2, siapa: 'Farel', klip: 'pakaiSandal' }, { t: 2, siapa: 'Farel', ke: dt(-0.1, 1.86), laju: 1.5, hadap: dt(-0.1, 0) }] },
      { lama: 3.3, acara: [[0.82, 'tejoKetuk'], [1.1, 'tejoKetuk'], [1.38, 'tejoKetuk']], kamera: { dari: t3(1.35, 1.35, 3.6), ke: t3(1.25, 1.33, 3.45), lihat: t3(-0.1, 1.12, 1.75), fov: 40, lama: 4 }, isyarat: [{ t: 0.4, siapa: 'Farel', klip: 'ketuk' }, { t: 2.1, siapa: 'Farel', klip: 'intip' }, { t: 2.9, siapa: 'Farel', klip: null }] },
      { lama: 3.4, acara: [[0.5, 'tejoAngin'], [2.6, 'tejoSandalKiri']], kamera: { dari: t3(3.3, 1.35, 11.6), ke: t3(3.2, 1.45, 11.9), lihat: t3(3.7, 1.45, 6.9), fov: 50, lama: 4 }, isyarat: [{ siapa: 'Farel', ke: LEPAS, laju: 1.7, hadap: dt(3.5, 8) }] },
      { lama: 1.7, kamera: { dari: t3(1.5, 1.2, 6.3), ke: t3(1.6, 1.25, 6.6), lihat: 'Farel', naik: -0.12, fov: 40, lama: 2 }, isyarat: [{ siapa: 'Farel', klip: 'kaget', mood: 'kaget', hadap: dt(2.5, 8), lihat: t3(3, 1.4, 8) }] },
    ],
  },
  /** B dan C. Lima belas ribu, lalu sandal. */
  limaBelasRibu: {
    ...DI_RUMAH, pemeran: { 'Bu Tejo': DALAM },
    babak: [
      { lama: 3.4, acara: [[0.6, 'tejoPintuBuka']], kamera: { dari: t3(2.5, 1.45, 7.4), ke: t3(2.1, 1.4, 6.6), lihat: t3(0.3, 0.95, 2.2), fov: 44, lama: 4 }, isyarat: [{ siapa: 'Farel', ke: dt(0.62, 4.75), laju: 1.5, hadap: dt(0, 1.5) }, { t: 1.3, siapa: 'Farel', lihat: 'Bu Tejo' }, { t: 1.5, siapa: 'Bu Tejo', ke: PINTU, laju: 0.9, lihat: EMBER_LIHAT }] },
      { ...TERIMA_KASIH, kamera: { dari: t3(0.95, 1.4, 5.1), ke: t3(0.9, 1.4, 4.95), lihat: 'Bu Tejo', naik: -0.16, fov: 38, lama: 4 }, isyarat: [{ siapa: 'Bu Tejo', lihat: EMBER_LIHAT }, { t: 0.9, siapa: 'Bu Tejo', lihat: 'Farel', mood: 'senang' }, { t: 2.2, siapa: 'Bu Tejo', mood: 'biasa' }] },
      ...DUDUK,
    ],
  },
  limaBelasRibuDibantu: {
    ...DI_RUMAH, pemeran: { 'Bu Tejo': TERAS },
    babak: [
      { ...TERIMA_KASIH, lama: 2.6, acara: [[0, 'tejoPintuBuka']], kamera: { dari: t3(2.5, 1.45, 7), ke: t3(2.1, 1.42, 6.4), lihat: t3(0.3, 1, 2.6), fov: 42, lama: 4 }, isyarat: [{ siapa: 'Farel', ke: dt(0.62, 4.75), laju: 1.5, hadap: dt(0, 1.5), lihat: 'Bu Tejo' }, { siapa: 'Bu Tejo', lihat: EMBER_LIHAT }, { t: 0.9, siapa: 'Bu Tejo', lihat: 'Farel', mood: 'senang' }, { t: 2.2, siapa: 'Bu Tejo', mood: 'biasa' }] },
      ...DUDUK,
    ],
  },
};
