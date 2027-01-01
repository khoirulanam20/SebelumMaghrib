import type { NamaGaya } from '../actors/sepeda';
import type { GameState } from './state';

// Sifat, ukuran, part, dan pemilik tiap sepeda. Data dan aturan saja, tanpa Three.js.
export const SIFAT = ['kecepatan', 'tarikan', 'kelincahan', 'ketahanan', 'rem'] as const;
export type Sifat = (typeof SIFAT)[number];
/** Bulatan tiap sifat: 1 sampai 5, boleh setengah. */
export type Spek = Record<Sifat, number>;
export type Bentuk = 'mini' | 'jengki' | 'bmx' | 'gunung';
/** Roda 16, 20, 24, dan 26 inci. */
export type UkuranRoda = 'kecil' | 'sedang' | 'besar' | 'dewasa';
export const TERTINGGI = 5, TERENDAH = 0.5;

const spek = (kecepatan: number, tarikan: number, kelincahan: number, ketahanan: number, rem: number): Spek => ({ kecepatan, tarikan, kelincahan, ketahanan, rem });
const jepit = (n: number) => Math.max(TERENDAH, Math.min(TERTINGGI, n));
const ubah = (s: Spek, ...oleh: Partial<Spek>[]): Spek => Object.fromEntries(SIFAT.map((k) => [k, jepit(oleh.reduce((n, o) => n + (o[k] ?? 0), s[k]))])) as Spek;

// ---------- dari bulatan ke rasa mengayuh ----------
/** Satu-satunya tempat menyetel rasa sepeda. Tiap baris berisi nilai untuk 1, 2, 3, 4, dan 5 bulatan; setengah bulatan ada di tengahnya. */
export const RASA = {
  /** Laju biasa dan laju mengebut (m/detik). Lari Farel 6,2, dan motor 10 sampai 14,5. */
  laju: [5.8, 6.7, 7.7, 8.7, 9.6], ngebut: [7.6, 9, 10.5, 12, 13.4],
  /** Tarikan: cepatnya sampai ke laju itu, dan beratnya menanjak (makin besar makin pelan). */
  gas: [1.05, 1.45, 1.9, 2.5, 3.2], tanjak: [10, 7.5, 5, 3, 1.6],
  /** Kelincahan: sudut setang terjauh, gaya samping terbesar, dan cepatnya setang menurut. */
  setir: [0.5, 0.6, 0.7, 0.74, 0.78], genggam: [8.5, 10.5, 13, 16, 19], sigap: [6, 8, 10, 12.5, 15],
  /** Ketahanan: goyangan setang di tanah kasar (radian), dan laju yang hilang tiap terpental di lubang. */
  goyah: [0.1, 0.07, 0.045, 0.022, 0.006], hentak: [0.12, 0.085, 0.05, 0.03, 0.015],
  /** Perlambatan waktu direm (m/detik tiap detik). */
  rem: [3.6, 5.5, 8, 11.5, 15],
} as const;
/** Nilai satu baris untuk sekian bulatan. */
export function nilai(baris: readonly number[], n: number): number { const i = Math.max(0, Math.min(baris.length - 2, Math.floor(n) - 1)); return baris[i] + (baris[i + 1] - baris[i]) * (n - 1 - i); }
export interface Rasa { laju: [number, number]; gas: number; tanjak: number; setir: number; genggam: number; sigap: number; goyah: number; hentak: number; rem: number }
export function rasa(s: Spek): Rasa {
  const n = (k: keyof typeof RASA, dari: Sifat) => nilai(RASA[k], s[dari]);
  return { laju: [n('laju', 'kecepatan'), n('ngebut', 'kecepatan')], gas: n('gas', 'tarikan'), tanjak: n('tanjak', 'tarikan'), setir: n('setir', 'kelincahan'), genggam: n('genggam', 'kelincahan'), sigap: n('sigap', 'kelincahan'), goyah: n('goyah', 'ketahanan'), hentak: n('hentak', 'ketahanan'), rem: n('rem', 'rem') };
}
/** Jarak berhenti dari laju `v` (m). */
export const jarakBerhenti = (s: Spek, v: number) => (v * v) / (2 * rasa(s).rem);
/** Sisa laju di tanjakan; `landai` = naik tiap meter. */
export const diTanjakan = (tanjak: number, landai: number) => 1 / (1 + tanjak * Math.max(0, landai - 0.02));
/** Kasarnya permukaan untuk goyangan setang. Yang tidak tertulis: halus. */
export const KASAR: Record<string, number> = { tanah: 0.7, rumput: 0.9, lumpur: 1.4, air: 1 };

// ---------- ukuran ----------
export const PENGARUH: Record<UkuranRoda, Partial<Spek>> = { kecil: { tarikan: 1, kelincahan: 1, kecepatan: -1 }, sedang: {}, besar: { kecepatan: 1, kelincahan: -1 }, dewasa: { kecepatan: 1, ketahanan: 1, tarikan: -1, kelincahan: -1 } };
/** Sepeda biasa dari tiap bentuk, dalam ukuran sedang. */
const DASAR: Record<Bentuk, Spek> = { mini: spek(2, 3, 3, 2, 2), jengki: spek(3, 3, 3, 2, 2), bmx: spek(3, 4, 5, 3, 3), gunung: spek(3, 3, 3, 4, 2) };
export const spekBiasa = (b: Bentuk, u: UkuranRoda) => ubah(DASAR[b], PENGARUH[u]);

// ---------- part bengkel ----------
export type Tingkat = 'biasa' | 'bagus' | 'balap';
export const NAIK: Record<Tingkat, number> = { biasa: 0.5, bagus: 1, balap: 1.5 };
/** Yang turun selalu setengah bulatan, berapa pun tingkatnya. */
export const TURUN = 0.5;
export type Tempat = 'ban' | 'gir' | 'rantai' | 'pelek' | 'rem' | 'setang' | 'pedal' | 'sadel' | 'girSusun' | 'per';
type Bertingkat = { tempat: Tempat; naik?: Sifat; turun?: Sifat; /** Tenaga Farel lebih awet. */ awet?: boolean; harga: Record<Tingkat, number> };
type Tunggal = { tempat: Tempat; tambah: Partial<Spek>; harga: number; /** Hanya untuk bentuk ini. */ untuk: Bentuk[] };
const harga = (biasa: number, bagus: number, balap: number): Record<Tingkat, number> => ({ biasa, bagus, balap });
/** Satu part untuk tiap tempat. Kuncinya nanti tersimpan di kaleng: jangan diganti. */
export const PART = {
  banHalus: { tempat: 'ban', naik: 'kecepatan', turun: 'ketahanan', harga: harga(800, 1800, 3500) }, banKasar: { tempat: 'ban', naik: 'ketahanan', turun: 'kecepatan', harga: harga(800, 1800, 3500) },
  girBesar: { tempat: 'gir', naik: 'kecepatan', turun: 'tarikan', harga: harga(1000, 2200, 4000) }, girKecil: { tempat: 'gir', naik: 'tarikan', turun: 'kecepatan', harga: harga(1000, 2200, 4000) },
  rantai: { tempat: 'rantai', naik: 'tarikan', harga: harga(600, 1500, 3000) },
  pelekRingan: { tempat: 'pelek', naik: 'tarikan', turun: 'ketahanan', harga: harga(1200, 2500, 4500) }, pelekPalang: { tempat: 'pelek', naik: 'ketahanan', turun: 'tarikan', harga: harga(1200, 2500, 4500) },
  rem: { tempat: 'rem', naik: 'rem', harga: harga(500, 1200, 2500) },
  setangBmx: { tempat: 'setang', naik: 'kelincahan', turun: 'kecepatan', harga: harga(1000, 2000, 4000) }, setangMenunduk: { tempat: 'setang', naik: 'kecepatan', turun: 'kelincahan', harga: harga(1000, 2000, 4000) },
  pedal: { tempat: 'pedal', naik: 'kelincahan', harga: harga(500, 1200, 2500) }, sadelEmpuk: { tempat: 'sadel', awet: true, harga: harga(500, 1200, 2500) },
  girSusun: { tempat: 'girSusun', tambah: { kecepatan: 1, tarikan: 1 }, harga: 5000, untuk: ['gunung', 'jengki'] }, perDepan: { tempat: 'per', tambah: { ketahanan: 1 }, harga: 3500, untuk: ['gunung'] },
} satisfies Record<string, Bertingkat | Tunggal>;
export type NamaPart = keyof typeof PART;
/** Part yang terpasang. `tingkat` kosong untuk part yang tidak bertingkat. */
export type Terpasang = Partial<Record<Tempat, { part: NamaPart; tingkat?: Tingkat }>>;
export const cocok = (n: NamaPart, b: Bentuk) => { const p: Bertingkat | Tunggal = PART[n]; return !('untuk' in p) || p.untuk.includes(b); };
/** Spek sesudah semua part dipasang. Dijumlahkan dulu semuanya, baru dibatasi 5 bulatan. */
export function denganPart(s: Spek, pasang: Terpasang): Spek {
  return ubah(s, ...Object.values(pasang).map(({ part, tingkat = 'biasa' }): Partial<Spek> => {
    const p: Bertingkat | Tunggal = PART[part]; if ('tambah' in p) return p.tambah;
    return { ...(p.naik && { [p.naik]: NAIK[tingkat] }), ...(p.turun && { [p.turun]: -TURUN }) };
  }));
}

// ---------- pemilik ----------
/** `pemilik` = nama di warga.ts. `sadel` dan `setang` = beda tinggi dari ukuran biasa (m). */
export interface DataSepeda { gaya: NamaGaya; bentuk: Bentuk; ukuran: UkuranRoda; pemilik: string; spek: Spek; sadel?: number; setang?: number; /** Boleh diambil, tetapi tidak pernah menjadi milik Farel. */ tetap?: boolean }
const BENTUK = (g: NamaGaya): Bentuk => (g.startsWith('jengki') ? 'jengki' : g.startsWith('bmx') ? 'bmx' : g.startsWith('gunung') ? 'gunung' : 'mini');
const sepeda = (pemilik: string, gaya: NamaGaya, ukuran: UkuranRoda, sadel = 0, setang = 0, khusus?: Spek, tetap?: boolean): DataSepeda => { const bentuk = BENTUK(gaya); return { gaya, bentuk, ukuran, pemilik, spek: khusus ?? spekBiasa(bentuk, ukuran), sadel, setang, tetap }; };
export const SEPEDA_FAREL = sepeda('Farel', 'farel', 'sedang', 0, 0, spek(2, 2, 3, 2, 1));
/** Sepeda yang diparkir di samping rumah: nomor rumahnya, atau `rental`. */
export const SEPEDA_RUMAH: Record<string, DataSepeda> = {
  2: sepeda('Alya', 'miniPink', 'kecil'), 5: sepeda('Bambang', 'jengki', 'dewasa', 0.008), 8: sepeda('Kevin', 'bmxBiru', 'kecil', 0.01), 11: sepeda('Marto', 'jengkiHijau', 'dewasa', -0.01, 0.01), 14: sepeda('Rendi', 'gunungUngu', 'besar', 0.01),
  17: sepeda('Nanda', 'bmxBiru', 'sedang', -0.01, 0.008), 20: sepeda('Reza', 'gunungUngu', 'kecil'), 23: sepeda('Adit', 'gunungUngu', 'sedang', 0.01, 0.01), 26: sepeda('Edi', 'jengki', 'dewasa', -0.01, 0.012),
  29: sepeda('Dafa', 'gunungKuning', 'besar', 0, 0, spek(4, 3, 2, 4, 2), true), 32: sepeda('Tika', 'miniPink', 'kecil', 0.012, 0.008), 35: sepeda('Asep', 'jengkiHijau', 'dewasa', 0.008), 38: sepeda('Wiryo', 'jengki', 'dewasa', -0.01, -0.01), rental: sepeda('Aldi', 'miniTosca', 'sedang', -0.008),
};
/** Milik teman-teman dan Pak RT, di samping rumahnya. Letaknya tersimpan di kaleng sesudah PARKIRAN: tambahkan hanya di belakang. */
export const SEPEDA_TOKOH: (DataSepeda & { rumah: number })[] = [
  { rumah: 15, ...sepeda('Rangga', 'bmxMerah', 'sedang', 0.01, 0, spek(3, 4, 5, 3, 3), true) }, { rumah: 13, ...sepeda('Nabila', 'miniTosca', 'sedang', 0, 0.01, spek(3, 3, 4, 2, 3), true) },
  { rumah: 30, ...sepeda('Rizky', 'jengkiHijau', 'dewasa', 0, 0, spek(4, 2, 2, 3, 2), true) }, { rumah: 12, ...sepeda('Suroso', 'jengki', 'dewasa', 0.01, 0.012, spek(3, 2, 2, 4, 3)) },
];
/** Yang diparkir di depan pasar, seurut dengan PARKIRAN: tiga becak, empat motor, lalu empat sepeda. */
export const PEMILIK_PASAR: (string | DataSepeda)[] = ['Sarip', 'Sarip', 'Sarip', 'Jaya', 'Mamat', 'Dulah', 'Wasis', sepeda('Kelik', 'jengki', 'dewasa', 0, 0.01), sepeda('Yuli', 'miniTosca', 'besar'), sepeda('Tio', 'bmxBiru', 'kecil', -0.008), sepeda('Bagus', 'gunungKuning', 'besar', -0.01, 0.01)];

// ---------- siapa boleh naik apa ----------
/** Langkah misi Mas Yanto (cerita.ts) selama sepedanya masih di gudang. */
const MASIH_DI_GUDANG = ['pagiGudang', 'rakKosong', 'dadah', 'kalah', 'keGudang', 'betulkan'];
/** Sepeda Farel didapat dari misi gudang, di hari berapa pun misinya dikerjakan. Simpanan lama yang belum memainkannya mendapatkannya lewat misi itu juga. */
export const sepedaFarelAda = (s: GameState) => 'utangYanto' in s.tamat || ('utangYanto' in s.misi && !MASIH_DI_GUDANG.includes(s.misi.utangYanto));
/** Sampai aturan mengambil sepeda orang dibuat, hanya sepeda sendiri yang bisa dinaiki. Becak dan motor ikut aturan yang sama. */
export const bolehNaik = (s: GameState, milikFarel: boolean) => milikFarel && sepedaFarelAda(s);

type Letak = { x: number; z: number };
/** Lebih jauh dari ini, sepedanya dulu dipinjam lalu ditinggal, bukan sekadar tersenggol (m). */
const TERSENGGOL = 3;
/** Letak sepeda orang saat kaleng dibuka: yang sedang dinaiki atau ditinggal jauh kembali ke pemiliknya. null = di tempat asalnya. */
export const letakMuat = <T extends Letak>(simpanan: T[], asal: Letak[], pinjam: number): (T | null)[] => asal.map((a, i) => { const q = simpanan[i]; return q && i !== pinjam && Math.hypot(q.x - a.x, q.z - a.z) < TERSENGGOL ? q : null; });
