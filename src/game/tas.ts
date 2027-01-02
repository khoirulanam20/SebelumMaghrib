import { PERMEN_TOPLES, bukuDibawa, hasilMarkas, permenTitipan } from './cerita';
import { catatanLayangan, sebutan } from './layangAturan';
import { belDiSepeda, bertanda } from './sampingan';
import type { GameState } from './state';
import { gimbotNyala } from './roda';
import { punyaGaco } from './kepingAturan';
import { jenisTazos, punyaBuku, TAZOS } from './tazosAturan';

// Isi tas Farel dan aturan muatnya. Tanpa Three.js.

export const KOTAK = 6;
/** Isi satu kotak. */
export const SEKOTAK = { ikan: 5, yuyu: 8, kelereng: 20, jagung: 10, permen: 20, umpan: 10, chiki: 4, /** Kertas, benang, dan lem layangan jadi satu. */ bahan: 6 };
/** Jajanan yang bisa disimpan dulu. Es mencair dan bakso berkuah, jadi keduanya harus langsung habis. */
export const TAHAN = ['cilok', 'siomay', 'telurGulung', 'gulali'] as const;
export type JajanTas = (typeof TAHAN)[number];
/** Jajanan di dalam tas, dan berapa bagian yang belum dimakan (0..1). */
export interface Bekal { n: JajanTas; sisa: number }
export const bisaDisimpan = (n: string): n is JajanTas => (TAHAN as readonly string[]).includes(n);

/** Ikan ditulis satu huruf per ekor, dari yang paling lama: k kecil, s sedang, b besar. Huruf besar = sudah bermalam. */
export type UkuranIkan = 'k' | 's' | 'b';
export const HARGA_IKAN: Record<UkuranIkan, number> = { k: 100, s: 200, b: 400 };
/** Ekor yang dihargai penuh dalam sehari, dan harga sesudahnya. */
export const LAKU_PENUH = 5, HARGA_SISA = 50;
/** `besar` = skala ikannya, 0,4 sampai 0,74. */
export const ukuranIkan = (besar: number): UkuranIkan => (besar < 0.48 ? 'k' : besar < 0.6 ? 's' : 'b');
/** Tidur semalam membuat ikannya tidak segar, dan lapak siap menerima ikan lagi. */
export function bermalam(s: GameState) { s.ikan = s.ikan.toUpperCase(); s.hariIni = s.hariIni.filter((q) => q !== 'jualIkan'); }

const terjual = (s: GameState) => s.hariIni.filter((q) => q === 'jualIkan').length;
/** Harga semua ikan kalau dijual sekarang. Yang paling mahal dihitung lebih dulu. */
export function hargaIkan(s: GameState): { total: number; basi: boolean; penuh: boolean } {
  const harga = [...s.ikan].map((h) => HARGA_IKAN[h.toLowerCase() as UkuranIkan] / (h === h.toLowerCase() ? 1 : 2)).sort((a, b) => b - a), sisa = Math.max(0, LAKU_PENUH - terjual(s));
  return { total: harga.reduce((n, h, i) => n + (i < sisa ? h : Math.min(h, HARGA_SISA)), 0), basi: s.ikan !== s.ikan.toLowerCase(), penuh: s.ikan.length > sisa };
}
/** Serahkan semua ikannya. Mengembalikan uang yang diterima. */
export function jualIkan(s: GameState): number { const { total } = hargaIkan(s); for (const _ of s.ikan) s.hariIni.push('jualIkan'); s.ikan = ''; return total; }

const kotak = (n: number, isi: number) => Math.ceil(n / isi), bahan = (s: GameState) => s.kertas + s.gelasan + s.lem;
export const terpakai = (s: GameState) => kotak(s.ikan.length, SEKOTAK.ikan) + kotak(s.kepiting, SEKOTAK.yuyu) + kotak(s.kelereng, SEKOTAK.kelereng) + kotak(s.jagung, SEKOTAK.jagung) + kotak(s.permen, SEKOTAK.permen) + kotak(s.umpan, SEKOTAK.umpan) + kotak(s.chiki, SEKOTAK.chiki) + kotak(bahan(s), SEKOTAK.bahan) + +s.mainan + s.bekal.length;
/** Masih muat ditambah `n` barang ini. */
export function muat(s: GameState, apa: keyof typeof SEKOTAK | 'bekal' | 'mainan', n = 1): boolean {
  const kini = apa === 'ikan' ? s.ikan.length : apa === 'yuyu' ? s.kepiting : apa === 'jagung' ? s.jagung : apa === 'permen' ? s.permen : apa === 'umpan' ? s.umpan : apa === 'chiki' ? s.chiki : apa === 'bahan' ? bahan(s) : s.kelereng;
  return terpakai(s) + (apa === 'bekal' || apa === 'mainan' ? n : kotak(kini + n, SEKOTAK[apa]) - kotak(kini, SEKOTAK[apa])) <= KOTAK;
}

export type Kelompok = 'semua' | 'makanan' | 'tangkapan' | 'mainan' | 'penting';
export const KELOMPOK: Record<Kelompok, string> = { semua: 'Semua', makanan: 'Makanan', tangkapan: 'Tangkapan', mainan: 'Mainan', penting: 'Penting' };
export type Gambar = 'ikan' | 'yuyu' | 'kelereng' | 'mobil' | 'garam' | 'jagung' | 'senter' | 'permen' | 'umpan' | 'chiki' | 'tazos' | 'kertas' | 'gelasan' | 'lem' | 'bambu' | 'layangan' | 'bukuUtang' | 'bukuKeping' | 'bel' | 'joran' | 'gimbot' | JajanTas;
/** `simpan` = jajanan di tangan masuk tas. */
export type Aksi = 'makan' | 'simpan' | 'lepas' | 'buang' | 'buka' | 'baca' | 'pasang' | 'bunyi' | 'main';
export interface Barang { id: string; nama: string; jumlah: number; gambar: Gambar; kelompok: Exclude<Kelompok, 'semua'>; kata: string; aksi: [Aksi, string][]; /** Untuk bekal: urutannya di tas. */ ke?: number }

const JAJAN: Record<JajanTas, [nama: string, kata: string]> = {
  cilok: ['Cilok', 'Sudah nggak ngebul, tapi bumbunya malah makin meresap.'], siomay: ['Siomay', 'Kolnya disisain buat terakhir. Atau buat ayam.'],
  telurGulung: ['Telur gulung', 'Tusuknya nyaris bolongin buku PR.'], gulali: ['Gulali', 'Semoga nggak nempel di tas.'],
};
const UKURAN: Record<UkuranIkan, string> = { k: 'kecil', s: 'sedang', b: 'besar' };
const rinciIkan = (s: GameState) => {
  const n = (['b', 's', 'k'] as const).map((u) => [u, [...s.ikan.toLowerCase()].filter((q) => q === u).length] as const).filter(([, j]) => j), basi = [...s.ikan].filter((q) => q !== q.toLowerCase()).length;
  return `${n.map(([u, j]) => `${j} ${UKURAN[u]}`).join(', ')}. ${basi === s.ikan.length ? 'Baunya sudah sampai ke buku PR.' : basi ? 'Yang kemarin mulai bau.' : 'Masih segar. Cepat dijual ke los ikan di pasar.'}`;
};
/** Semua yang tampil di tas. `tangan` = jajanan yang sedang dipegang, `air` = Farel di dekat kali, `sepeda` = sepedanya sendiri terjangkau. */
export function isiTas(s: GameState, tangan: string | null, air: boolean, sepeda = false): Barang[] {
  const b: Barang[] = [];
  if (tangan && bisaDisimpan(tangan)) b.push({ id: 'tangan', nama: `${JAJAN[tangan][0]} di tangan`, jumlah: 1, gambar: tangan, kelompok: 'makanan', kata: muat(s, 'bekal') ? 'Bisa disimpan dulu buat nanti.' : 'Tasnya penuh, habiskan saja.', aksi: muat(s, 'bekal') ? [['simpan', 'Simpan']] : [] });
  s.bekal.forEach((q, ke) => b.push({ id: `bekal${ke}`, ke, nama: JAJAN[q.n][0], jumlah: 1, gambar: q.n, kelompok: 'makanan', kata: q.sisa < 0.99 ? 'Tinggal separuh jalan. Enaknya masih utuh.' : JAJAN[q.n][1], aksi: [...(tangan ? [] : [['makan', 'Makan'] as [Aksi, string]]), ['buang', 'Buang']] }));
  if (s.permen) b.push({ id: 'permen', nama: 'Permen Aksara', jumlah: s.permen, gambar: 'permen', kelompok: 'makanan', kata: 'Manis. Susah kalau cuma makan satu.', aksi: tangan ? [] : [['makan', 'Makan satu']] });
  if (s.chiki) b.push({ id: 'chiki', nama: 'Kriuk berhadiah', jumlah: s.chiki, gambar: 'chiki', kelompok: 'makanan', kata: 'Digoyang bunyinya klotak. Pasti ada keping gambarnya.', aksi: tangan ? [] : [['buka', 'Buka satu']] });
  if (s.ikan) b.push({ id: 'ikan', nama: 'Ikan', jumlah: s.ikan.length, gambar: 'ikan', kelompok: 'tangkapan', kata: rinciIkan(s), aksi: [air ? ['lepas', 'Lepas ke kali'] : ['buang', 'Buang satu']] });
  if (s.kepiting) b.push({ id: 'yuyu', nama: 'Yuyu', jumlah: s.kepiting, gambar: 'yuyu', kelompok: 'tangkapan', kata: s.kepiting > 5 ? 'Rame banget di dalam. Jangan taruh tangan sembarangan.' : 'Capitnya kecil, tapi galak.', aksi: [['lepas', 'Lepas satu']] });
  b.push({ id: 'gimbot', nama: 'Gimbot', jumlah: 1, gambar: 'gimbot', kelompok: 'mainan', kata: gimbotNyala(s) ? 'Baterai baru dari Mbah. Isinya dua game.' : 'Baterainya habis di jalan. Padahal tadi hampir menang.', aksi: gimbotNyala(s) && !tangan ? [['main', 'Main']] : [] });
  if (s.kelereng) b.push({ id: 'kelereng', nama: 'Kelereng', jumlah: s.kelereng, gambar: 'kelereng', kelompok: 'mainan', kata: 'Bunyinya ketahuan tiap kali lari.', aksi: [] });
  if (s.jagung) b.push({ id: 'jagung', nama: 'Jagung', jumlah: s.jagung, gambar: 'jagung', kelompok: 'mainan', kata: 'Ayam sekampung langsung kenal aku.', aksi: [['buang', 'Buang segenggam']] });
  if (s.umpan) b.push({ id: 'umpan', nama: 'Umpan pelet', jumlah: s.umpan, gambar: 'umpan', kelompok: 'mainan', kata: 'Baunya aneh, tapi ikan besar suka. Kepakai sendiri kalau mancing.', aksi: [] });
  { const n = Object.values(s.tazos).reduce((a, q) => a + q, 0); if (n) b.push({ id: 'tazos', nama: 'Keping gambar', jumlah: n, gambar: 'tazos', kelompok: 'mainan', kata: punyaGaco(s) ? 'Diikat karet bareng gaco besi dari Dafa.' : 'Diikat karet biar nggak berceceran.', aksi: [] }); }
  if (punyaBuku(s)) b.push({ id: 'bukuKeping', nama: 'Buku koleksi', jumlah: 1, gambar: 'bukuKeping', kelompok: 'mainan', kata: jenisTazos(s) === TAZOS.length ? 'Dari Dafa. Semua halamannya sudah terisi.' : 'Dari Dafa. Halamannya masih ada yang kosong.', aksi: [['baca', 'Buka']] });
  if (s.kertas) b.push({ id: 'kertas', nama: 'Kertas layangan', jumlah: s.kertas, gambar: 'kertas', kelompok: 'mainan', kata: 'Digulung biar nggak kusut.', aksi: [] });
  if (s.gelasan) b.push({ id: 'gelasan', nama: 'Benang gelasan', jumlah: s.gelasan, gambar: 'gelasan', kelompok: 'mainan', kata: 'Tajam. Pegangnya jangan sembarangan.', aksi: [] });
  if (s.lem) b.push({ id: 'lem', nama: 'Lem dan karet', jumlah: s.lem, gambar: 'lem', kelompok: 'mainan', kata: 'Tutupnya sudah lengket duluan.', aksi: [] });
  if (s.bambu) b.push({ id: 'bambu', nama: 'Bambu', jumlah: s.bambu.length, gambar: 'bambu', kelompok: 'mainan', kata: 'Diikat di samping tas. Tinggal diraut di teras Mbah.', aksi: [] });
  s.layangan.forEach((l, i) => b.push({ id: `layangan${i}`, nama: `Layangan ${sebutan(l).toLowerCase()}`, jumlah: 1, gambar: 'layangan', kelompok: 'mainan', kata: catatanLayangan(l), aksi: [['buang', 'Buang']] }));
  if (s.mainan) b.push({ id: 'mobil', nama: 'Mobil balap', jumlah: 1, gambar: 'mobil', kelompok: 'mainan', kata: 'Baterainya sudah dicopot, sesuai pesan masnya.', aksi: [] });
  if (permenTitipan(s)) b.push({ id: 'permenToples', nama: 'Permen dari toples', jumlah: PERMEN_TOPLES, gambar: 'permen', kelompok: 'penting', kata: hasilMarkas(s) === 'bayar' ? 'Uangnya sudah kuselipkan di bawah toples. Ditunggu di markas.' : 'Lengket di tangan. Ditunggu di markas.', aksi: [] });
  if (s.garam) b.push({ id: 'garam', nama: 'Garam', jumlah: 1, gambar: 'garam', kelompok: 'penting', kata: 'Titipan Mbah buat Pak RT. Jangan sampai basah.', aksi: [] });
  if (s.senter) b.push({ id: 'senter', nama: 'Senter', jumlah: 1, gambar: 'senter', kelompok: 'penting', kata: 'Dari Mbah. Kalau redup, dipukul sedikit.', aksi: [] });
  if (bukuDibawa(s)) b.push({ id: 'bukuUtang', nama: 'Buku utang Mbah', jumlah: 1, gambar: 'bukuUtang', kelompok: 'penting', kata: 'Tulisan tangan Mbah semua. Jangan sampai hilang.', aksi: [['baca', 'Baca']] });
  if (bertanda(s, 'belKuno')) b.push({ id: 'bel', nama: 'Bel kuno', jumlah: 1, gambar: 'bel', kelompok: 'penting', kata: belDiSepeda(s) ? 'Dari Mbah Karso. Sudah terpasang di sepedaku.' : sepeda ? 'Dari Mbah Karso. Pas banget buat setang sepedaku.' : 'Dari Mbah Karso. Dekati sepedamu dulu buat masang.', aksi: belDiSepeda(s) ? [] : [...(sepeda ? [['pasang', 'Pasang di sepeda'] as [Aksi, string]] : []), ['bunyi', 'Bunyikan']] });
  if (bertanda(s, 'joranRizky')) b.push({ id: 'joran', nama: 'Joran dari Rizky', jumlah: 1, gambar: 'joran', kelompok: 'penting', kata: 'Terlalu panjang buat masuk tas. Kutaruh di rak dermaga.', aksi: [] });
  return b;
}
/** Keluarkan satu barang dari tas. Ikan yang paling lama keluar lebih dulu. */
export function keluarkan(s: GameState, b: Barang) {
  if (b.id === 'ikan') { const i = Math.max(0, [...s.ikan].findIndex((q) => q !== q.toLowerCase())); s.ikan = s.ikan.slice(0, i) + s.ikan.slice(i + 1); }
  else if (b.id.startsWith('layangan')) s.layangan.splice(+b.id.slice(8), 1); else if (b.id === 'jagung') s.jagung = Math.max(0, s.jagung - 1); else if (b.id === 'permen') s.permen = Math.max(0, s.permen - 1); else if (b.id === 'yuyu') s.kepiting = Math.max(0, s.kepiting - 1); else if (b.ke !== undefined) s.bekal.splice(b.ke, 1);
}
