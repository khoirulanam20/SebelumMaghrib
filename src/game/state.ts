import { BAWAAN_AKU, type Aku } from './aku';
import { PETAK_KEPITING, type P2 } from '../world/layout';

// State murni tanpa Three.js: calon data yang nanti dipegang server multiplayer.
/** Pilihan Farel di hari penentuan; kosong = belum memilih. */
export type Penentuan = '' | 'bela' | 'ikut' | 'netral' | 'damai';
export interface GameState {
  /** Nama dan penampilan pemain. */
  aku: Aku;
  /** `day` = tanggal cerita. Hanya maju kalau misi utama hari itu beres (hari.ts). */
  hour: number; day: number; money: number;
  ikan: number; kepiting: number; garam: boolean; mainan: boolean;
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
  /** Timbangan saat hari penentuan dimulai: ini yang menentukan ending. */
  timbanganPenentuan: number; penentuan: Penentuan;
  /** Pilihan yang sudah diambil: "misi.langkah" ke nama opsinya. */
  pilih: Record<string, string>;
  /** Yang sudah dihitung pada tanggal cerita ini: tindakan kecil dan pulang malam. */
  hariIni: string[];
  /** Sudah pamit main sampai malam. Hangus saat tidur. */
  izin: boolean;
  /** Berapa hari Farel pulang telat. */
  terlambat: number;
  /** Kalimat Buku Tulis yang ditulis Farel tiap malam: tanggal cerita ke kalimatnya. */
  buku: Record<string, string>;
  /** Petunjuk tombol yang sudah dikuasai pemain, dan berapa kali tiap interaksi dipakai (ajar.ts). */
  ajar: Record<string, number>;
}
/** State kosong. Untuk permainan baru pakai `awalCerita` di misi.ts, yang sekalian memulai misi pertama. */
export const newState = (): GameState => ({ aku: { ...BAWAAN_AKU.laki }, hour: 8, day: 1, money: 500, ikan: 0, kepiting: 0, garam: false, mainan: false, goals: 0, misi: {}, tamat: {}, lacak: '', bab: '', timbangan: 0, timbanganPenentuan: 0, penentuan: '', pilih: {}, hariIni: [], izin: false, terlambat: 0, buku: {}, ajar: {} });

export const NEED = { ikan: 2, kepiting: 3, gol: 3 };
export const PRICE = { garam: 500, esLilin: 200, ikan: 500, kepiting: 300, angkot: 500, ps: 500, mainan: 5000, esKrim: 1000, dingdong: 500, gulali: 100, cilok: 200, telurGulung: 300, siomay: 300, bakso: 500 };

export const FISH_AT: P2 = { x: 61, z: -24 };
/** Petak kepiting terdekat dari kampung. */
export const CRAB_AT: P2 = [...PETAK_KEPITING].map((q) => q.titik[Math.floor(q.titik.length / 2)]).sort((a, b) => Math.hypot(a.x - 21.5, a.z - 21.5) - Math.hypot(b.x - 21.5, b.z - 21.5))[0] ?? { x: 21.5, z: 21.5 };

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id');
