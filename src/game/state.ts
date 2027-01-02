import { BAWAAN_AKU, type Aku } from './aku';
import type { CatatanBantuan } from './bantuanAturan';
import type { Berita } from './kabar';
import type { Layangan } from './layangAturan';
import type { CatatanUcap } from './pilihan';
import type { Marah } from './watak';
import type { Bekal } from './tas';
import { sampinganKosong, type CatatanSampingan } from './sampingan';
import { type P2 } from '../world/layout';

// State murni tanpa Three.js: calon data yang nanti dipegang server multiplayer.
/** Pilihan Farel di hari penentuan; kosong = belum memilih. */
export type Penentuan = '' | 'bela' | 'ikut' | 'netral' | 'damai';
export interface GameState {
  /** Nama dan penampilan pemain. */
  aku: Aku;
  /** `day` = tanggal cerita. Hanya maju kalau misi utama hari itu beres (hari.ts). */
  hour: number; day: number; money: number;
  /** Satu huruf per ekor, lihat tas.ts. */ ikan: string; kepiting: number; /** Jajanan yang disimpan di tas. */ bekal: Bekal[]; garam: boolean; mainan: boolean;
  /** Kelereng yang dibawa Farel: didapat dari menang, dipertaruhkan, atau dibeli. */ kelereng: number;
  /** Genggam jagung untuk ayam. */ jagung: number; /** Nilai tertinggi di gimbot. */ rekorBalok: number; rekorAngkasa: number; /** Senter pemberian Mbah. */ senter: boolean;
  /** Dari warung Mbah: permen dan umpan pelet, per butir. */ permen: number; umpan: number; /** Berapa kali sudah membantu jaga warung, di luar misi. */ jaga: number;
  /** Chiki yang belum dibuka, kepingan tazos (id ke jumlahnya), dan berapa kali berturut-turut dapat yang dobel (tazosAturan.ts). */ chiki: number; tazos: Record<string, number>; tazosSial: number;
  /** Bahan layangan, batang bambu (satu huruf per batang), hari batang di kebun ditebang, dan layangan jadi (layangAturan.ts). `layangTahu` = sudah diajari Rizky memilih bambu. */ kertas: number; gelasan: number; lem: number; bambu: string; bambuTebang: Record<string, number>; layangan: Layangan[]; layangTahu: boolean;
  goals: number;
  /** Misi yang sedang berjalan: id misi ke nama langkahnya. Awal tiap langkah adalah checkpoint. */
  misi: Record<string, string>;
  /** Misi yang sudah tamat: id misi ke hari tamatnya. Urutannya dipakai Buku Tulis. */
  tamat: Record<string, number>;
  /** Misi yang dilacak pemain; kosong = pilih otomatis. */
  lacak: string;
  /** Bab terakhir yang kartunya sudah tampil. */
  bab: string;
  /** -100 (pengakuan sosial) sampai +100 (integritas). Hanya diubah lewat timbangan.ts. */
  timbangan: number;
  /** Timbangan sesudah pilihan hari 12: ini yang menentukan ending. */
  timbanganPenentuan: number; penentuan: Penentuan;
  /** Pilihan yang sudah diambil: "misi.langkah" ke nama opsinya. */
  pilih: Record<string, string>;
  /** Yang sudah dihitung pada tanggal cerita ini: tindakan kecil dan pulang malam. */
  hariIni: string[];
  /** Sudah pamit main sampai malam. Hangus saat tidur. */
  izin: boolean;
  /** Berapa hari Farel pulang telat. */
  terlambat: number;
  /** Berapa kali Farel dibawa ke puskesmas. */
  celaka: number;
  /** Kalimat Buku Tulis yang ditulis Farel tiap malam: tanggal cerita ke kalimatnya. */
  buku: Record<string, string>;
  /** Kabar tentang Farel, dan siapa saja yang sudah tahu (kabar.ts). */
  kabar: Berita[];
  /** Petunjuk tombol yang sudah dikuasai pemain, dan berapa kali tiap interaksi dipakai (ajar.ts). */
  ajar: Record<string, number>;
  /** Nama warga yang sudah disapa Farel (kenalan.ts). Yang dikenal lewat cerita tidak dicatat di sini. */
  kenal: string[];
  /** Keakraban dengan tiap orang, menurut namanya: bertambah dari berbagi jajan, bukan nama baik. */ akrab: Record<string, number>;
  /** Warga yang sedang marah ke Farel, menurut namanya (watak.ts). */
  marah: Record<string, Marah>;
  /** Kalimat yang sudah terpakai, per situasi (pilihan.ts). */
  ucap: CatatanUcap;
  /** Pekerjaan kecil dari warga (bantuanAturan.ts). */
  bantuan: CatatanBantuan;
  /** Side quest yang ditemukan sendiri (sampingan.ts). */
  sampingan: CatatanSampingan;
  /** Isi perut dan tenaga, 0 sampai 1 (tenaga.ts). `lelah` = tenaganya habis dan belum boleh lari. `minum` = sudah minum hari ini. */
  perut: number; tenaga: number; lelah: boolean; minum: boolean;
  /** Rasa senang, 0 sampai 1 (senang.ts). */ senang: number;
  /** Waktu makan yang sudah lewat hari ini: dua huruf depan tiap waktu makan. */ makan: string;
}
/** State kosong. Untuk permainan baru pakai `awalCerita` di misi.ts, yang sekalian memulai misi pertama. */
export const newState = (): GameState => ({ aku: { ...BAWAAN_AKU.laki }, hour: 8, day: 1, money: 500, ikan: '', kepiting: 0, bekal: [], garam: false, mainan: false, kelereng: 0, jagung: 0, rekorBalok: 0, rekorAngkasa: 0, senter: false, permen: 0, umpan: 0, jaga: 0, chiki: 0, tazos: {}, tazosSial: 0, kertas: 0, gelasan: 0, lem: 0, bambu: '', bambuTebang: {}, layangan: [], layangTahu: false, perut: 1, tenaga: 1, senang: 0.5, lelah: false, minum: false, makan: '', goals: 0, misi: {}, tamat: {}, lacak: '', bab: '', timbangan: 0, timbanganPenentuan: 0, penentuan: '', pilih: {}, ucap: {}, hariIni: [], izin: false, terlambat: 0, celaka: 0, buku: {}, kabar: [], ajar: {}, kenal: [], akrab: {}, marah: {}, bantuan: { benih: 0, beres: {}, tunda: {}, kali: {}, kini: null }, sampingan: sampinganKosong() });

/** Menit di dalam game tiap satu detik bermain. */
export const MENIT_PER_DETIK = 24 / 48;
/** Kelereng yang dipasang tiap main lagi, dan isi satu kali beli. */
export const TARUHAN = 2, SEBUNGKUS = 5;
export const PRICE = { garam: 500, esLilin: 200, angkot: 500, ps: 500, mainan: 5000, kelereng: 200, jagung: 100, esKrim: 1000, dingdong: 500, gulali: 100, cilok: 200, telurGulung: 300, siomay: 300, bakso: 500 };

export const FISH_AT: P2 = { x: 61, z: -24 };

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id');
