import type { WargaName } from '../actors/warga';
import { PLACES, type P2 } from '../world/layout';
import { LACAK, tugasBantuan } from './bantuanAturan';
import { BAB, MISI as CERITA } from './cerita';
import { newState, type GameState } from './state';
import type { Panduan } from './pemandu';
import { SAMPINGAN, letakTemuan } from './sampingan';
import { geser } from './timbangan';
import { SEHARI_HARI, aturSembunyi, type Tempat, type Tokoh } from './tokoh';

// Aturan misi, tanpa Three.js dan tanpa tampilan. Menambah misi = menambah satu isian di cerita.ts.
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
  /** Tulisan pengganti saat hadiahnya masuk. */ rincian?: (s: GameState) => string | undefined;
  hadiah?: number;
  /** Harga yang dibayar lebih dulu. Kalau uangnya kurang, `kurang` yang diucapkan dan misinya tetap maju. */
  bayar?: number; kurang?: Kata[];
  efek?: (s: GameState) => void;
}
/** Yang dimainkan sendiri oleh pemain, di game/kegiatan. */
export type NamaKegiatan = 'ojek' | 'dikejar' | 'tendang' | 'latihan' | 'tanding' | 'sapu' | 'ayam' | 'jaga' | 'jagaRutin' | 'pancing' | 'kelereng' | 'permen' | 'betulkan' | 'belajar' | 'kejar' | 'jemuran' | 'cariSepi' | 'siMbah' | 'pungutJemuran' | 'cariKeping' | 'ajarKeping' | 'jagaMarkas';
export interface Langkah {
  /** Hanya bisa dikerjakan sampai jam ini, dan alasannya. Setelahnya menunggu besok pagi. */
  sampai?: [jam: number, alasan: string];
  tugas: (s: GameState) => string;
  /** Tempat yang ditunjuk penanda. Nama tokoh = ikuti tokohnya. */
  di: (s: GameState) => P2 | Tokoh | null;
  /** Yang dicari harus ditemukan sendiri: titik kuningnya baru muncul di `di` kalau Farel lebih jauh dari `r` meter. */
  samar?: { di: P2; r: number };
  /** Tokoh yang harus ada walaupun penandanya menunjuk tempat lain. */
  perlu?: Tokoh;
  /** Baru bisa dikerjakan mulai hari cerita dan jam ini. */
  hari?: number; jam?: number;
  /** Misi malam: Farel sudah diizinkan keluar, jadi tidak dihitung pulang telat. */
  malam?: boolean;
  /** Tokoh yang berada di tempat lain selama langkah ini; null = tidak ada di luar. */
  letak?: Partial<Record<Tokoh, Tempat | null>>;
  /** Warga tambahan yang berdiri di tempatnya selama langkah ini. Namanya dipakai `orang()` dan `pemeran`, dan ia datang serta pulang di luar pandangan. */
  warga?: Record<string, { look: WargaName; di: Tempat }>;
  /** Langkah berikutnya kalau bukan yang tertulis setelahnya. */
  lanjut?: (s: GameState) => string;
  bicara?: Partial<Record<Tokoh, Obrolan>>;
  /** Obrolan yang mulai sendiri begitu pemain sedekat `r` meter dari `di`. `adegan` = diputar sebagai cutscene. `gumam` = tampil sambil pemain tetap bergerak. */
  tiba?: Obrolan & { r: number; adegan?: string | ((s: GameState) => string); gumam?: boolean; /** Menunggu orang ini berhenti berjalan dulu. */ tunggu?: Tokoh };
  /** Seseorang berjalan di depan dan Farel mengikutinya. `tiba` baru mulai setelah keduanya sampai. */
  pandu?: Panduan;
  /** Kegiatan yang memajukan langkah. Tanpa `label` mulai sendiri dalam `r` meter; dengan `label` lewat tombol interaksi. Hasilnya tersimpan di `s.pilih`. */
  kegiatan?: { nama: NamaKegiatan; r: number; label?: string };
  /** Pengingat dari tokoh lain, tidak memajukan apa pun. */
  ingat?: Partial<Record<Tokoh, Ucapan>>;
  /** Dijalankan saat langkah dimulai atau diulang dari checkpoint. */
  masuk?: (s: GameState) => void;
  /** Maju sendiri begitu benar. */
  selesai?: (s: GameState) => boolean;
  /** Kembali ke langkah lain kalau syaratnya hilang, misalnya bahan masaknya dijual. */
  mundur?: { kalau: (s: GameState) => boolean; ke: string };
}
/** Yang memberi tahu Farel di pagi hari ke mana ia harus pergi. Tanpa `kata`, kabarnya sudah jadi bagian ceritanya, jadi tugasnya langsung tampil. */
export interface KabarMisi { dari: string; kata?: string; /** Di mana kabarnya didapat: saat sarapan atau di dekat orangnya, dari kertas di meja makan, atau terdengar begitu bangun. */ saat?: 'sarapan' | 'catatan' | 'bangun' }
export interface Misi {
  judul: string;
  /** Wajib untuk misi utama. */ kabar?: KabarMisi;
  /** Misi utama membuka kartu bab; misi sampingan ditawarkan tokoh dan boleh berjalan bersamaan. */
  bab?: string;
  /** Hari cerita saat misinya terbuka. Misi utama yang punya hari menahan tanggal sampai beres. */
  hari?: number;
  buka: (s: GameState) => boolean;
  /** Side quest: menunggu selama tokoh ini dibutuhkan misi utama. */ butuh?: Tokoh[];
  tawaran?: { dari: Tokoh; kata: string; terima: string };
  langkah: Record<string, Langkah>;
  /** Tulisan tangan di Buku Tulis setelah tamat, dan nama coretannya. */
  catatan: string | ((s: GameState) => string); gambar: string;
}
export interface Bab { nomor: string; judul: string; adegan?: string }
/** Misi cerita dan side quest yang ditemukan sendiri. */
const MISI: Record<string, Misi> = { ...CERITA, ...SAMPINGAN };
export { BAB, MISI };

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
const lewat = (s: GameState, l?: Langkah) => !!l?.sampai && (s.hour >= l.sampai[0] || s.hour < 5);
/** Misi utama hari ini masih membutuhkan tokoh ini, sekarang atau di langkah berikutnya. */
export function dibutuhkan(s: GameState, t: Tokoh): boolean {
  for (const id in s.misi) if (MISI[id].bab && !menungguHari(s, id)) { const n = Object.keys(MISI[id].langkah); for (const k of n.slice(n.indexOf(s.misi[id]))) { const l = MISI[id].langkah[k]; if (l.perlu === t || l.letak?.[t] || l.pandu?.siapa === t || l.bicara?.[t]) return true; } }
  return false;
}
const dipinjam = (s: GameState, id: string) => MISI[id].butuh?.find((t) => dibutuhkan(s, t));
/** Side quest yang sedang diikuti pemain. Selama itu cerita utama menunggu, jadi cutscenenya tidak menyela. */
export function menahan(s: GameState): string | null { const id = s.lacak; return id in SAMPINGAN && id in s.misi && !menunggu(s, id) ? id : null; }
const menunggu = (s: GameState, id: string): boolean => { const l = langkah(s, id); return (!!MISI[id].bab && !!menahan(s)) || !!dipinjam(s, id) || menungguHari(s, id) || (l?.jam ?? 0) > s.hour || lewat(s, l ?? undefined); };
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
/** Side quest yang tidak diikuti selagi ada cerita: temannya tidak menuntun, jadi ceritanya tidak ikut menunggu. */
const dikesampingkan = (s: GameState, id: string) => !MISI[id].bab && s.lacak !== id && aktif(s).some((o) => MISI[o].bab);
/** Langkah pertama yang bisa dikerjakan dan punya `apa`. */
export function kini<K extends 'tiba' | 'kegiatan' | 'pandu'>(s: GameState, apa: K): { id: string; isi: NonNullable<Langkah[K]>; di: P2 | null } | null {
  for (const id of aktif(s)) { const l = langkah(s, id)!, isi = l[apa]; if (isi && !(apa === 'pandu' && dikesampingkan(s, id))) return { id, isi, di: tugasKini(s, id).di }; }
  return null;
}
/** Kegiatan selesai: catat hasilnya, lalu majukan misinya. */
export function usai(s: GameState, id: string, hasil?: string): Kabar { if (hasil) s.pilih[`${id}.${s.misi[id]}`] = hasil; return maju(s, id); }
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
  if (t === 'Mas Yanto') aturSembunyi(s);
  for (const id of aktif(s)) { const l = langkah(s, id)!.letak; if (l && t in l) return l[t]!; }
  return (!dibutuhkan(s, t) && letakTemuan(s, t)) || SEHARI_HARI[t](s);
}
export const jamTeks = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}.${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
/** Tulisan tugas dan tempatnya untuk satu misi, termasuk saat harus menunggu. */
export function tugasKini(s: GameState, id: string): { tugas: string; di: P2 | null } {
  const l = langkah(s, id)!, di = l.di(s), siapa = typeof di === 'string' ? di : l.perlu;
  if (menungguHari(s, id)) return { tugas: 'Lanjut besok. Tidur dulu di rumah.', di: null };
  const lain = dipinjam(s, id); if (lain) return { tugas: `${lain} lagi ada perlu. Dilanjutkan nanti.`, di: null };
  const dulu = MISI[id].bab ? menahan(s) : null; if (dulu) return { tugas: `Selesaikan dulu: ${MISI[dulu].judul}.`, di: null };
  if (lewat(s, l)) return { tugas: `${l.sampai![1]} Lanjut besok.`, di: null };
  if ((l.jam ?? 0) > s.hour) return { tugas: `${l.tugas(s)} (mulai jam ${jamTeks(l.jam!)})`, di: null };
  const q = siapa && letakTokoh(s, siapa);
  if (siapa && !q) return { tugas: `${siapa} sudah pulang. Temui lagi besok.`, di: null };
  return { tugas: l.tugas(s), di: typeof di === 'string' ? (q as Tempat).bicara ?? (q as Tempat) : di };
}
/** Sesudah jam ini tugasnya langsung tampil tanpa menunggu kabar. */
const KABAR_SAMPAI = 9;
/** Tanda di `s.hariIni`: tugasnya sudah boleh tampil, dan kalimat kabarnya sudah diucapkan. */
export const tandaTahu = (id: string) => `tahu:${id}`, tandaDengar = (id: string) => `dengar:${id}`;
/** Misi utama yang masih di langkah pertamanya pagi ini dan kabarnya belum diucapkan. */
export const kabarPagi = (s: GameState) => Object.keys(s.misi).find((id) => MISI[id].bab && MISI[id].kabar?.kata && s.misi[id] === langkahKe(id, 0) && !menungguHari(s, id) && s.hour < KABAR_SAMPAI && !s.hariIni.includes(tandaDengar(id))) ?? null;
/** Tugas dan penandanya belum tampil karena menunggu kabar. */
const belumDikabari = (s: GameState, id: string) => kabarPagi(s) === id && !s.hariIni.includes(tandaTahu(id));
const TANPA_WARGA: NonNullable<Langkah['warga']> = {};
/** Warga tambahan yang diminta langkah yang sedang berjalan. */
export function wargaMisi(s: GameState) { for (const id of aktif(s)) { const w = langkah(s, id)!.warga; if (w) return w; } return TANPA_WARGA; }
/** Siang hari misinya masih belum didatangi: warga yang ditemui boleh mengingatkan. Kalimatnya hanya cocok kalau tujuannya warung. */
export const perluDiingatkan = (s: GameState) => s.hour >= KABAR_SAMPAI && aktif(s).some((id) => MISI[id].kabar?.kata && s.misi[id] === langkahKe(id, 0) && tugasKini(s, id).di === PLACES.warung);
/** Yang tampil di HUD, peta, dan kaleng. */
export function ringkas(s: GameState): { judul: string; tugas: string; di: P2 | null } {
  const id = berjalan(s)[0]; if (id && belumDikabari(s, id)) return { judul: 'Selamat pagi', tugas: 'Sarapan dulu, baru main.', di: null };
  const b = s.lacak === LACAK || !id ? tugasBantuan(s) : null; if (b) return b;
  return id ? { judul: MISI[id].judul, ...tugasKini(s, id) } : { judul: 'Hari Bebas', tugas: s.hour >= 17 ? 'Udah sore. Pulang dan tidur di rumah.' : (Object.keys(MISI).some((id) => MISI[id].bab && !(id in s.tamat)) ? 'Main sepuasnya. Besok ada cerita lagi.' : 'Main sepuasnya.'), di: null };
}
/** Titik kuning untuk Farel yang berdiri di `p`: tujuannya, kecuali yang harus dicari sendiri. */
export function titikKuning(s: GameState, p: P2): P2 | null { const di = ringkas(s).di, id = berjalan(s).find((q) => tugasKini(s, q).di === di), m = di && id ? langkah(s, id)?.samar : undefined; return m ? (Math.hypot(m.di.x - p.x, m.di.z - p.z) > m.r ? m.di : null) : di; }
export const catatan = (s: GameState, id: string) => { const c = MISI[id].catatan; return typeof c === 'function' ? c(s) : c; };
/** Bab dari misi utama yang sedang berjalan. */
export const babKini = (s: GameState) => { const id = Object.keys(s.misi).find((q) => MISI[q].bab); return id ? MISI[id].bab! : null; };
