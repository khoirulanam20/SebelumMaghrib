import { PLACES, type P2 } from '../world/layout';
import { CRAB_AT, FISH_AT, NEED, PRICE, newState, type GameState } from './state';
import { geser } from './timbangan';
import { KELUAR, SEHARI_HARI, type Tempat, type Tokoh } from './tokoh';

// Misi sebagai data, tanpa Three.js dan tanpa tampilan. Menambah misi = menambah satu isian di MISI.
// Nama misi dan langkah tersimpan di kaleng pemain: jangan diganti tanpa memindahkan simpanan lama di simpan.ts.
export type Kata = [siapa: string, teks: string];
/** Ucapan tetap, atau yang bergantung pada pilihan sebelumnya dan timbangan. */
export type Ucapan = Kata[] | ((s: GameState) => Kata[]);
export const ucap = (u: Ucapan, s: GameState) => (typeof u === 'function' ? u(s) : u);
export { TOKOH, type Tokoh } from './tokoh';

/** Satu jawaban dalam sebuah pilihan. */
export interface Opsi {
  teks: string;
  /** Geseran timbangan: positif = integritas, negatif = pengakuan sosial. */
  bobot?: number;
  /** Opsinya hanya muncul kalau benar. Pemain tidak diberi tahu. */
  kalau?: (s: GameState) => boolean;
  /** Tanggapan setelah dipilih. */
  kata?: Ucapan;
  hadiah?: number; efek?: (s: GameState) => void;
  /** Langkah berikutnya, kalau bercabang; TAMAT = misinya selesai. */
  ke?: string;
}
/** Nama opsi tersimpan di `s.pilih`: jangan diganti. Paling banyak 4 yang muncul bersamaan. */
export interface Pilihan { tanya: Kata; opsi: Record<string, Opsi> }
export const TAMAT = 'tamat', OPSI_MAKS = 4;

/** Obrolan yang memajukan langkah begitu selesai diucapkan. */
export interface Obrolan {
  kata: Ucapan;
  /** Pertanyaan setelah `kata` selesai. Langkahnya baru maju setelah dijawab. */
  pilih?: Pilihan;
  /** Tulisan di tombol interaksi, kalau berbeda dari biasanya. */
  label?: string;
  hadiah?: number;
  /** Harga yang dibayar lebih dulu. Kalau uangnya kurang, `kurang` yang diucapkan dan misinya tetap maju. */
  bayar?: number; kurang?: Kata[];
  efek?: (s: GameState) => void;
}
export interface Langkah {
  tugas: (s: GameState) => string;
  /** Tempat yang ditunjuk penanda. Nama tokoh = ikuti tokohnya. */
  di: (s: GameState) => P2 | Tokoh | null;
  /** Tokoh yang harus ada walaupun penandanya menunjuk tempat lain. */
  perlu?: Tokoh;
  /** Baru bisa dikerjakan mulai hari cerita dan jam ini. */
  hari?: number; jam?: number;
  /** Misi malam: Farel sudah diizinkan keluar, jadi tidak dihitung pulang telat. */
  malam?: boolean;
  /** Tokoh yang berada di tempat lain selama langkah ini; null = tidak ada di luar. */
  letak?: Partial<Record<Tokoh, Tempat | null>>;
  /** Langkah berikutnya kalau bukan yang tertulis setelahnya. */
  lanjut?: (s: GameState) => string;
  bicara?: Partial<Record<Tokoh, Obrolan>>;
  /** Pengingat dari tokoh lain, tidak memajukan apa pun. */
  ingat?: Partial<Record<Tokoh, Ucapan>>;
  /** Dijalankan saat langkah dimulai atau diulang dari checkpoint. */
  masuk?: (s: GameState) => void;
  /** Maju sendiri begitu benar. */
  selesai?: (s: GameState) => boolean;
  /** Kembali ke langkah lain kalau syaratnya hilang, misalnya bahan masaknya dijual. */
  mundur?: { kalau: (s: GameState) => boolean; ke: string };
}
export interface Misi {
  judul: string;
  /** Misi utama membuka kartu bab; misi sampingan ditawarkan tokoh dan boleh berjalan bersamaan. */
  bab?: string;
  /** Hari cerita saat misinya terbuka. Misi utama yang punya hari menahan tanggal sampai beres. */
  hari?: number;
  buka: (s: GameState) => boolean;
  tawaran?: { dari: Tokoh; kata: string; terima: string };
  langkah: Record<string, Langkah>;
  /** Tulisan tangan di Buku Tulis setelah tamat, dan nama coretannya. */
  catatan: string | ((s: GameState) => string); gambar: string;
}
export interface Bab { nomor: string; judul: string; adegan?: string }
export const BAB: Record<string, Bab> = {
  liburan: { nomor: 'Liburan sekolah, 2003', judul: 'Bocil Kampung', adegan: 'pembuka' },
  kota: { nomor: 'Uang jajan terkumpul', judul: 'Pergi ke Kota', adegan: 'kota' },
};

const bahanCukup = (s: GameState) => s.ikan >= NEED.ikan && s.kepiting >= NEED.kepiting;
export const MISI: Record<string, Misi> = {
  disuruhIbu: {
    judul: 'Disuruh Ibu', bab: 'liburan', buka: () => true, gambar: 'garam',
    catatan: 'Hari ini disuruh beli garam. Kembaliannya boleh buat aku! Besok-besok mau deh disuruh lagi.',
    langkah: {
      temuiIbu: { tugas: () => 'Temui Ibu di depan rumah', di: () => 'Ibu', bicara: { Ibu: { hadiah: 1000, kata: [['Ibu', 'Mumpung libur, tolong beliin garam di warung Bu Tini, ya.'], ['Ibu', 'Ini uangnya seribu. Jangan mampir main PS dulu!']] } } },
      beliGaram: {
        tugas: () => 'Beli garam di Warung Bu Tini', di: () => 'Bu Tini', ingat: { Ibu: [['Ibu', 'Garamnya mana? Warungnya di pinggir jalan besar itu, lho.']] },
        bicara: { 'Bu Tini': { label: `Beli garam (Rp${PRICE.garam})`, bayar: PRICE.garam, kata: [['Bu Tini', 'Garam satu, ya. Salam buat ibumu!']], kurang: [['Bu Tini', 'Uangnya kurang, ya? Ya udah, bawa dulu garamnya. Nanti bilang ibumu.']], efek: (s) => { s.garam = true; } } },
      },
      antarGaram: { tugas: () => 'Antar garam ke Ibu', di: () => 'Ibu', bicara: { Ibu: { kata: [['Ibu', 'Nah, pinter. Kembaliannya buat kamu.'], ['Ibu', 'Tadi Udin nyariin, katanya di lapangan. Magrib pulang, ya!']], efek: (s) => { s.garam = false; } } } },
    },
  },
  anakLapangan: {
    judul: 'Anak Lapangan', bab: 'liburan', buka: (s) => 'disuruhIbu' in s.tamat, gambar: 'bola',
    catatan: 'Nyetak 3 gol ke gawang adiknya Udin! Dikasih dua ribu. Kakiku bau rumput.',
    langkah: {
      temuiUdin: { tugas: () => 'Temui Udin di lapangan bola', di: () => 'Udin', bicara: { Udin: { kata: [['Udin', 'Akhirnya datang juga! Adikku lagi jadi kiper di gawang timur.'], ['Udin', 'Kalau kamu bisa cetak 3 gol, hadiah lomba dari Pak RT buat kamu. Lari sambil tendang biar kencang!']] } } },
      cetakGol: {
        tugas: (s) => `Cetak gol ke gawang timur (${Math.min(s.goals, NEED.gol)}/${NEED.gol})`, di: () => ({ x: -3, z: 49 }), masuk: (s) => { s.goals = 0; }, selesai: (s) => s.goals >= NEED.gol,
        ingat: { Udin: [['Udin', 'Gawang yang timur, yang ada kipernya. Yang barat itu gawang kita!']] },
      },
      laporUdin: { tugas: () => 'Balik ke Udin', di: () => 'Udin', bicara: { Udin: { hadiah: 2000, kata: [['Udin', 'Gila, jago juga kamu! Nih, hadiahnya dua ribu.'], ['Udin', 'Oh iya, Siti ngajak masak-masakan di kebun belakang rumahmu.']] } } },
    },
  },
  masakMasakan: {
    judul: 'Masak-masakan', bab: 'liburan', buka: (s) => 'anakLapangan' in s.tamat, gambar: 'wajan',
    catatan: 'Masak ikan sama yuyu bareng Siti. Asapnya kena mata terus. Tapi laku dijual, lho!',
    langkah: {
      temuiSiti: { tugas: () => 'Temui Siti di kebun belakang', di: () => 'Siti', bicara: { Siti: { kata: [['Siti', 'Tungkunya udah jadi, tapi belum ada yang dimasak.'], ['Siti', 'Cariin 2 ikan di kali sama 3 yuyu di sawah, ya. Yuyunya jangan dikejar lari, nanti kabur. Jalan pelan aja.']] } } },
      cariBahan: {
        tugas: (s) => `Ikan di kali ${Math.min(s.ikan, NEED.ikan)}/${NEED.ikan} · Yuyu di sawah ${Math.min(s.kepiting, NEED.kepiting)}/${NEED.kepiting}`, di: (s) => (s.ikan < NEED.ikan ? FISH_AT : s.kepiting < NEED.kepiting ? CRAB_AT : PLACES.tungku), selesai: bahanCukup,
        ingat: { Siti: [['Siti', 'Ikan ada di kali sebelah timur. Yuyu ada di petak sawah yang nggak ada padinya.']] },
      },
      masak: { tugas: () => 'Masak bareng Siti di tungku', di: () => PLACES.tungku, perlu: 'Siti', mundur: { kalau: (s) => !bahanCukup(s), ke: 'cariBahan' } },
    },
  },
  mobilBalap: {
    judul: 'Mobil Balap', bab: 'kota', buka: (s) => 'masakMasakan' in s.tamat, gambar: 'mobil',
    catatan: 'Punya mobil balap sendiri!! Udin sampai melongo. Baterainya jangan lupa dicopot.',
    langkah: {
      beliMainan: { tugas: (s) => `Beli mobil balap di Mall Ceria (Rp${Math.min(s.money, PRICE.mainan).toLocaleString('id')}/5.000)`, di: () => PLACES.tokoMainan, selesai: (s) => s.mainan },
      pamer: { tugas: () => 'Pamerkan mobil balapmu ke Udin', di: () => 'Udin', bicara: { Udin: { kata: [['Udin', 'WAH! Mobil balap beneran?! Pinjem dong, sekali aja!'], ['Udin', 'Besok kita bikin lintasan di pos ronda. Kamu juaranya kampung ini!']] } } },
    },
  },
  undangan: {
    judul: 'Undangan Kerja Bakti', buka: (s) => 'disuruhIbu' in s.tamat, gambar: 'surat',
    tawaran: { dari: 'Pak RT', kata: 'Kebetulan. Minggu pagi ada kerja bakti. Bisa bantu Bapak antar undangannya?', terima: 'Siap, Pak!' },
    catatan: 'Bantu Pak RT antar undangan kerja bakti. Katanya aku kurir paling cepat sekampung.',
    langkah: {
      keWarung: { tugas: () => 'Antar undangan ke Bu Tini', di: () => 'Bu Tini', ingat: { 'Pak RT': [['Pak RT', 'Undangan pertama buat Bu Tini di warung, ya.']] }, bicara: { 'Bu Tini': { label: 'Kasih undangan Pak RT', kata: [['Bu Tini', 'Kerja bakti lagi? Bilang Pak RT, gorengannya dari Ibu. Tapi piringnya dibalikin!']] } } },
      keUdin: { tugas: () => 'Antar undangan ke Udin', di: () => 'Udin', ingat: { 'Pak RT': [['Pak RT', 'Tinggal rumah Udin. Anaknya pasti lagi di lapangan.']] }, bicara: { Udin: { kata: [['Udin', 'Yah, kerja bakti... Pulangnya boleh main bola, kan? Ya udah, nanti kukasih Bapak.']] } } },
      lapor: { tugas: () => 'Balik ke Pak RT', di: () => 'Pak RT', bicara: { 'Pak RT': { hadiah: 1000, kata: [['Pak RT', 'Cepat sekali! Nih, buat jajan. Hari Minggu kamu ikut juga, ya.']] } } },
    },
  },
};

export type Kabar = { jenis: 'mulai' | 'maju' | 'mundur' | 'tamat'; id: string };
const langkahKe = (id: string, n: number) => Object.keys(MISI[id].langkah)[n];
export const langkah = (s: GameState, id: string): Langkah | undefined => MISI[id]?.langkah[s.misi[id]];
export const sedang = (s: GameState, id: string, nama: string) => s.misi[id] === nama;
/** Apakah opsi ini yang diambil di langkah itu ("misi.langkah"). */
export const memilih = (s: GameState, di: string, opsi: string) => s.pilih[di] === opsi;

/** Isian awal permainan baru, di luar newState(). Hanya diubah oleh misi contoh (dev/contoh.ts). */
export const AWAL: Partial<GameState> = {};
export function awalCerita(): GameState { const s = { ...newState(), ...AWAL }; segarkan(s); return s; }

// ---------- hari dan jam ----------
const hariLangkah = (s: GameState, id: string) => langkah(s, id)?.hari ?? MISI[id].hari ?? 0;
/** Langkahnya baru untuk hari berikutnya. */
export const menungguHari = (s: GameState, id: string) => hariLangkah(s, id) > s.day;
const menunggu = (s: GameState, id: string) => menungguHari(s, id) || (langkah(s, id)?.jam ?? 0) > s.hour;
const terbuka = (s: GameState, id: string) => !(id in s.misi) && !(id in s.tamat) && (MISI[id].hari ?? 0) <= s.day && MISI[id].buka(s);
/** Misi utama yang menahan tanggal cerita: jatuh hari ini atau sebelumnya, dan belum selesai. */
export const belumBeres = (s: GameState) => Object.keys(s.misi).filter((id) => MISI[id].bab && MISI[id].hari !== undefined && !menungguHari(s, id));
export const berizinMalam = (s: GameState) => Object.keys(s.misi).some((id) => langkah(s, id)?.malam && !menungguHari(s, id));

// ---------- perpindahan ----------
function masuk(s: GameState, id: string, nama: string) { s.misi[id] = nama; MISI[id].langkah[nama].masuk?.(s); }
export function mulai(s: GameState, id: string): Kabar { masuk(s, id, langkahKe(id, 0)); return { jenis: 'mulai', id }; }
/** Pindah ke langkah berikutnya, atau tamatkan misinya. `ke` = cabang yang dipilih pemain. */
export function maju(s: GameState, id: string, ke?: string): Kabar {
  const berikut = ke ?? langkah(s, id)?.lanjut?.(s) ?? langkahKe(id, Object.keys(MISI[id].langkah).indexOf(s.misi[id]) + 1);
  if (berikut && berikut !== TAMAT) { masuk(s, id, berikut); return { jenis: 'maju', id }; }
  delete s.misi[id]; s.tamat[id] = s.day; if (s.lacak === id) s.lacak = '';
  return { jenis: 'tamat', id };
}
/** Opsi yang boleh dilihat pemain sekarang. */
export const opsiTerbuka = (s: GameState, p: Pilihan): [string, Opsi][] => Object.entries(p.opsi).filter(([, o]) => o.kalau?.(s) ?? true);
/** Catat pilihannya, geser timbangan, lalu majukan misinya. Semuanya sekaligus, jadi tidak pernah tersimpan setengah. */
export function putuskan(s: GameState, id: string, nama: string, o: Opsi): Kabar {
  s.pilih[`${id}.${s.misi[id]}`] = nama; geser(s, o.bobot ?? 0); o.efek?.(s);
  return maju(s, id, o.ke);
}
/** Jalankan semua perpindahan yang syaratnya sudah terpenuhi. Aman dipanggil kapan saja. */
export function segarkan(s: GameState): Kabar[] {
  const k: Kabar[] = [];
  for (let berubah = true; berubah; ) {
    berubah = false;
    for (const id of Object.keys(s.misi)) {
      if (menunggu(s, id)) continue;
      const l = langkah(s, id)!;
      if (l.selesai?.(s)) { k.push(maju(s, id)); berubah = true; }
      else if (l.mundur?.kalau(s)) { masuk(s, id, l.mundur.ke); k.push({ jenis: 'mundur', id }); berubah = true; }
    }
    for (const id of Object.keys(MISI)) if (MISI[id].bab && terbuka(s, id)) { k.push(mulai(s, id)); berubah = true; }
  }
  return k;
}

/** Misi berjalan: yang dilacak paling depan, lalu misi utama, lalu sampingan. Yang menunggu hari atau jam paling belakang. */
export function berjalan(s: GameState): string[] {
  const nilai = (id: string) => (id === s.lacak ? 0 : menunggu(s, id) ? 3 : MISI[id].bab ? 1 : 2);
  return Object.keys(s.misi).sort((a, b) => nilai(a) - nilai(b));
}
const aktif = (s: GameState) => berjalan(s).filter((id) => !menunggu(s, id));
export function obrolan(s: GameState, t: Tokoh): { id: string; o: Obrolan } | null {
  for (const id of aktif(s)) { const o = langkah(s, id)!.bicara?.[t]; if (o) return { id, o }; }
  return null;
}
export function pengingat(s: GameState, t: Tokoh): Kata[] | null {
  for (const id of aktif(s)) { const k = langkah(s, id)!.ingat?.[t]; if (k) return ucap(k, s); }
  return null;
}
export const tawaran = (s: GameState, t: Tokoh) => Object.keys(MISI).find((id) => MISI[id].tawaran?.dari === t && terbuka(s, id)) ?? null;

/** Tempat tokoh sekarang; null = sudah pulang atau tidak ada di luar. Misi yang berjalan menang atas kebiasaan sehari-hari. */
export function letakTokoh(s: GameState, t: Tokoh): Tempat | null {
  for (const id of aktif(s)) { const l = langkah(s, id)!.letak; if (l && t in l) return l[t]!; }
  const q = SEHARI_HARI[t]; return s.hour >= KELUAR && s.hour < (q.pulang ?? 24) ? q : null;
}
export const jamTeks = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}.${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
/** Tulisan tugas dan tempatnya untuk satu misi, termasuk saat harus menunggu. */
export function tugasKini(s: GameState, id: string): { tugas: string; di: P2 | null } {
  const l = langkah(s, id)!, di = l.di(s), siapa = typeof di === 'string' ? di : l.perlu;
  if (menungguHari(s, id)) return { tugas: 'Lanjut besok. Tidur dulu di rumah.', di: null };
  if ((l.jam ?? 0) > s.hour) return { tugas: `${l.tugas(s)} (mulai jam ${jamTeks(l.jam!)})`, di: null };
  const q = siapa && letakTokoh(s, siapa);
  if (siapa && !q) return { tugas: `${siapa} sudah pulang. Temui lagi besok.`, di: null };
  return { tugas: l.tugas(s), di: typeof di === 'string' ? (q as Tempat).bicara ?? (q as Tempat) : di };
}
/** Yang tampil di HUD, peta, dan kaleng. */
export function ringkas(s: GameState): { judul: string; tugas: string; di: P2 | null } {
  const id = berjalan(s)[0];
  return id ? { judul: MISI[id].judul, ...tugasKini(s, id) } : { judul: 'Hari Bebas', tugas: 'Main sepuasnya di kampung!', di: null };
}
export const catatan = (s: GameState, id: string) => { const c = MISI[id].catatan; return typeof c === 'function' ? c(s) : c; };
/** Bab dari misi utama yang sedang berjalan. */
export const babKini = (s: GameState) => { const id = Object.keys(s.misi).find((q) => MISI[q].bab); return id ? MISI[id].bab! : null; };
