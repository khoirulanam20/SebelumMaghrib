import { DERMAGA, HOUSES, PLACES, diTapak, type P2 } from '../world/layout';
import { JALUR, SAMPINGAN_JALUR } from './jalurAturan';
import type { Langkah, Misi } from './misi';
import type { GameState } from './state';
import { LETAK, hadap, type Tempat, type Tokoh } from './tokoh';

// Side quest yang ditemukan sendiri: isi misinya, dan bagaimana ia ditemukan. Tanpa Three.js.
// Menambah side quest = satu isian di SAMPINGAN dan satu di TEMUAN, lalu lakon tawarannya di lakonSampingan.ts.
// Nama misi, langkah, dan tanda tersimpan di kaleng pemain: jangan diganti.

/** Disimpan di kaleng. `tunda` = boleh muncul lagi mulai hari ini. `dengar` = 1 pernah dilihat, 2 pernah diceritakan orangnya. */
export interface CatatanSampingan {
  tunda: Record<string, number>; dengar: Record<string, 1 | 2>;
  /** Hari pertama orangnya menunggu di tempat ke-`ke`. */ sejak: Record<string, number>; ke: Record<string, number>;
  /** Hadiah dan hal kecil yang sudah terjadi, misalnya `belKuno`. */ tanda: string[];
  /** Panggilan terakhir: harinya, sudah berapa kali hari itu, dan jamnya. */ panggil: { hari: number; kali: number; jam: number };
}
export const sampinganKosong = (): CatatanSampingan => ({ tunda: {}, dengar: {}, sejak: {}, ke: {}, tanda: [], panggil: { hari: 0, kali: 0, jam: 0 } });
export const bertanda = (s: GameState, t: string) => s.sampingan.tanda.includes(t);
export const tandai = (s: GameState, t: string) => { if (!bertanda(s, t)) s.sampingan.tanda.push(t); };
/** Bel dari Mbah Karso: di tas sampai dipasang di sepeda. */
export const belDiTas = (s: GameState) => bertanda(s, 'belKuno') && !bertanda(s, 'belPasang'), belDiSepeda = (s: GameState) => bertanda(s, 'belKuno') && bertanda(s, 'belPasang');
export const hapusTanda = (s: GameState, t: string) => { s.sampingan.tanda = s.sampingan.tanda.filter((q) => q !== t); };

/** Cara menemukannya: orangnya menunggu, memanggil saat Farel lewat, kejadiannya terlihat, atau diceritakan orang lain. */
export type Cara = 'menunggu' | 'panggil' | 'lihat' | 'dengar';
export interface Temuan {
  id: string; cara: Cara; /** Nama yang tampil dan dipakai lakonnya. */ siapa: string;
  /** Tokoh cerita yang harus bebas, dan yang dipindahkan ke `tempat`. */ tokoh?: Tokoh;
  /** Tempatnya menunggu. Kalau beberapa hari tidak ditemukan, ia pindah ke tempat berikutnya. */ tempat: Tempat[];
  jam: [dari: number, sampai: number]; /** Jarak tombol sapanya (m). */ r: number;
  /** Diucapkan sambil melambai saat Farel lewat. */ panggil?: string;
  /** Nama lakon tawarannya. Pilihannya selalu `ya` dan `nanti`. */ lakon: string; opsi: { ya: string; nanti: string };
  /** Kalimat Buku Tulis: baru terlihat, dan sudah diceritakan tetapi belum dibantu. */ dengar: [terlihat: string, diceritakan: string];
}
/** Hari menunggu sesudah ditolak, dan sebelum pindah tempat. */
export const TUNDA_SAMPINGAN = 2, PINDAH_SESUDAH = 3;

// ---------- Mancing Bareng Rizky ----------
const R30 = HOUSES[30], /** Di jalan masuk pagarnya. */ RIZKY_RUMAH: Tempat = { ...diTapak(R30, -0.3, 7), yaw: R30.rot + 0.35 }, RIZKY_GANG: Tempat = hadap({ x: PLACES.panggil.x - 2.4, z: PLACES.panggil.z + 0.3 }, { x: PLACES.panggil.x + 2, z: PLACES.panggil.z + 0.6 });
/** Jarak Farel ke dermaga sebelum permainannya mulai (m). */
const R_DERMAGA = 2.4;
const keDermaga = (dari: P2): Langkah => ({
  sampai: [16.6, 'Udah sore, ikannya udah pada tidur.'], jam: 6, tugas: () => 'Ikut Rizky ke dermaga', di: () => PLACES.mancing, perlu: 'Rizky', letak: { Rizky: LETAK.dermaga }, lanjut: () => 'mancing',
  pandu: { siapa: 'Rizky', dari, ke: LETAK.dermaga, kata: [[3, 'Rizky', 'Aku diajarin Bapak mancing. Katanya, separuhnya itu nunggu.'], [0.7, 'Farel', 'Terus separuhnya lagi?'], [0.5, 'Rizky', 'Nunggu juga.']] },
  tiba: { r: 5, adegan: 'siapMancing', kata: [] },
});

// ---------- Barang Hilang ----------
/** Teras rumah nomor 1. u ke kanan rumahnya, v ke arah gang; tingginya diukur dari lantai teras. */
export const RUMAH_KARSO = 1, tk = (u: number, v: number) => diTapak(HOUSES[RUMAH_KARSO], u, v);
const K = HOUSES[RUMAH_KARSO];
export const KARSO = {
  ambang: tk(-0.08, 1.2), /** Di luar jangkauan daun pintu, tempatnya menunggu pintu menutup atau membuka. */ luar: tk(-0.22, 2.55), /** Dari sana ke belakang mejanya. */ lewatMeja: [tk(0.1, 2.0), tk(0.7, 1.98)], /** Dari belakang meja ke depan kursi. */ lewatKursi: [tk(2.16, 1.98), tk(2.2, 2.5), tk(2.72, 2.52)],
  meja: { ...tk(1.4, 1.98), yaw: K.rot } as Tempat, kursi: { ...tk(2.72, 1.95), yaw: K.rot, duduk: 0.42 } as Tempat,
};
/** Tinggi mejanya, dan muka lacinya. */ export const TINGGI_MEJA = 0.6, LACI = { u: 1.95, v: 2.55, y: 0.5 } as const;
/** Tempat Farel duduk mendengarkan ceritanya. */ export const DUDUK_FAREL = tk(1.95, 3);
/** Tempurung kepalanya di dunia, diisi mbahKarso.ts untuk adegan yang mengambil kacamatanya. */ export const kepalaKarso = { x: 0, y: 1.6, z: 0 };
/** Benda yang bisa diperiksa: letak tombolnya, tulisannya, dan yang dikatakan Mbah Karso. */
export const PERIKSA: Record<string, { di: P2; label: string; kata: string }> = {
  koran: { di: tk(0.98, 2.62), label: 'Lihat korannya', kata: 'Tadi Mbah baca koran. Terus matanya capek, kacamatanya Mbah naikkan.' },
  catur: { di: tk(1.42, 2.62), label: 'Lihat papan caturnya', kata: 'Main catur sendiri itu pusing, Nak. Mbah garuk-garuk kepala, kok ada yang keras.' },
  cangkir: { di: tk(1.86, 2.62), label: 'Lihat cangkirnya', kata: 'Kalau ngopi, kacamatanya berembun. Jadi Mbah singkirkan dulu ke atas.' },
  kursi: { di: tk(2.62, 2.5), label: 'Lihat kursi goyangnya', kata: 'Di kursi nggak ada, kok. Sudah Mbah duduki, nggak bunyi krek.' },
};
/** Pilihan waktu bicara dengannya. Tidak ada yang menyebut di mana kacamatanya. */
export const OPSI_KACAMATA: [string, string][] = [['tunjuk', 'Tunjuk tempatnya'], ['meja', 'Ambil diam-diam, bilang ketemu di meja'], ['lagi', 'Cari lagi dulu']];
export const OPSI_SIMBAH: [string, string][] = [['lepas', 'Lepas lagi'], ['bawa', 'Bawa pulang buat Mbah']];

export const SAMPINGAN: Record<string, Misi> = {
  mancingRizky: {
    judul: 'Mancing Bareng Rizky', buka: (s) => 'temanPertama' in s.tamat, butuh: ['Rizky'], gambar: 'simbah',
    catatan: (s) => (s.pilih['mancingRizky.mancing'] === 'bawa' ? 'Aku dapat Si Mbah, ikan paling besar di kali. Mbah menggorengnya buat makan malam. Besoknya air di dermaga tenang sekali.' : 'Aku dapat Si Mbah, ikan paling besar di kali. Terus kami lepas lagi. Rizky ngasih jorannya buat aku.'),
    langkah: {
      jalan: keDermaga(RIZKY_RUMAH), jalanDua: keDermaga(RIZKY_GANG),
      mancing: { sampai: [17, 'Udah sore, ikannya udah pada tidur.'], jam: 6, tugas: () => 'Tangkap Si Mbah bareng Rizky', di: () => PLACES.mancing, perlu: 'Rizky', letak: { Rizky: LETAK.mancing }, kegiatan: { nama: 'siMbah', r: R_DERMAGA }, lanjut: (s) => (s.pilih['mancingRizky.mancing'] === 'bawa' ? 'pulang' : 'tamat') },
      pulang: { tugas: () => 'Bawa ikannya pulang ke Mbah', di: () => 'Mbah', letak: { Rizky: RIZKY_RUMAH }, selesai: (s) => bertanda(s, 'ikanDiMbah') },
    },
  },
  barangHilang: {
    judul: 'Barang Hilang', /** Hadiahnya bel, jadi menunggu Farel punya sepeda. Mulai besok paginya, supaya Mbah Karso tidak berpindah di depan mata. */ buka: (s) => (s.tamat.utangYanto ?? Infinity) < s.day, gambar: 'bel',
    catatan: (s) => (s.pilih['barangHilang.cari'] === 'tunjuk' ? 'Kacamata Mbah Karso ada di kepalanya sendiri. Dia malah ketawa. Aku dikasih bel sepeda kuno.' : 'Kacamata Mbah Karso ketemu. Di mana ketemunya, itu rahasiaku. Aku dikasih bel sepeda kuno.'),
    langkah: { cari: { jam: 7, sampai: [17.25, 'Mbah Karso sudah masuk rumah.'], tugas: () => 'Bantu cari kacamata Mbah Karso', di: () => tk(1.4, 2.9), selesai: (s) => ['tunjuk', 'meja'].includes(s.pilih['barangHilang.cari']) } },
  },
  ...SAMPINGAN_JALUR,
};
export const TEMUAN: Temuan[] = [
  { id: 'mancingRizky', cara: 'menunggu', siapa: 'Rizky', tokoh: 'Rizky', tempat: [RIZKY_RUMAH, RIZKY_GANG], jam: [6.5, 13.5], r: 2.2, panggil: 'Rel! Sini, Rel!', lakon: 'ajakMancing', opsi: { ya: 'Ayo!', nanti: 'Nanti, ya' }, dengar: ['Rizky nungguin seseorang. Jorannya dua.', 'Rizky ngajak mancing. Katanya ada ikan gede.'] },
  { id: 'barangHilang', cara: 'lihat', siapa: 'Mbah Karso', tempat: [KARSO.meja], jam: [7, 16.75], r: 2.3, lakon: 'kacamataHilang', opsi: { ya: 'Aku bantu cari, Mbah', nanti: 'Nanti ya, Mbah' }, dengar: ['Mbah di rumah sebelah meraba-raba meja terus. Kayak ada yang dicari.', 'Mbah Karso kehilangan kacamata.'] },
  { id: 'jagaMarkas', cara: 'panggil', siapa: 'Rangga', tokoh: 'Rangga', tempat: [LETAK.depanRumah, LETAK.tiangWarung], jam: [8, 15.5], r: 2.2, panggil: 'Rel! Sini bentar!', lakon: 'titipMarkas', opsi: { ya: 'Oke, aku jaga', nanti: 'Nanti, ya' }, dengar: ['Rangga nyariin aku. Nggak tahu kenapa.', 'Katanya markas lagi kosong. Rangga nyari yang mau jaga.'] },
];
export const temuan = (id: string) => TEMUAN.find((t) => t.id === id)!;

// ---------- keadaan, tanpa melihat misi utama ----------
/** Sedang bisa ditemukan hari dan jam ini. */
export function terbukaTemuan(s: GameState, t: Temuan) { return !(t.id in s.misi) && !(t.id in s.tamat) && (s.sampingan.tunda[t.id] ?? 0) <= s.day && s.hour >= t.jam[0] && s.hour < t.jam[1] && SAMPINGAN[t.id].buka(s); }
export const tempatTemuan = (s: GameState, t: Temuan) => t.tempat[Math.min(t.tempat.length - 1, s.sampingan.ke[t.id] ?? 0)];
/** Tempat tokoh cerita selama ia menunggu Farel. */
export function letakTemuan(s: GameState, tokoh: Tokoh): Tempat | null { for (const t of TEMUAN) if (t.tokoh === tokoh && terbukaTemuan(s, t)) return tempatTemuan(s, t); return null; }
/** Yang menurut jalur hanya dihitung selama posisinya masih cocok. */
export const masihAda = (s: GameState, id: string) => !(id in JALUR) || SAMPINGAN[id].buka(s);
/** Satu kalimat di Buku Tulis untuk tiap yang pernah dilihat tetapi belum dibantu. */
export const terdengar = (s: GameState) => TEMUAN.filter((t) => !(t.id in s.misi) && !(t.id in s.tamat) && s.sampingan.dengar[t.id] && masihAda(s, t.id)).map((t) => t.dengar[s.sampingan.dengar[t.id] - 1]);
/** Kaleng lama belum punya isian ini. */
export function rapikanSampingan(d: unknown): CatatanSampingan {
  const k = sampinganKosong(); if (!d || typeof d !== 'object' || Array.isArray(d)) return k; const q = d as Record<string, unknown>, ada = (id: string) => TEMUAN.some((t) => t.id === id), angka = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const baca = (v: unknown, ke: Record<string, number>) => { if (v && typeof v === 'object') for (const [id, n] of Object.entries(v)) if (ada(id) && angka(n)) ke[id] = Math.floor(n); };
  baca(q.tunda, k.tunda); baca(q.sejak, k.sejak); baca(q.ke, k.ke); const dengar: Record<string, number> = {}; baca(q.dengar, dengar); for (const [id, n] of Object.entries(dengar)) if (n === 1 || n === 2) k.dengar[id] = n;
  if (Array.isArray(q.tanda)) k.tanda = [...new Set(q.tanda.filter((t): t is string => typeof t === 'string'))]; const p = q.panggil as CatatanSampingan['panggil'] | undefined; if (p && angka(p.hari) && angka(p.kali) && angka(p.jam)) k.panggil = { hari: p.hari, kali: p.kali, jam: p.jam };
  return k;
}
/** Letak rak tempat joran pemberian Rizky disimpan. */
export const RAK_JORAN: P2 = { x: DERMAGA.rak.x + 0.13, z: DERMAGA.rak.z + 0.12 };
