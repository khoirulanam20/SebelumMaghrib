import { belumBeres, berizinMalam, segarkan, type Kabar } from './misi';
import { kalimatMalam } from './buku';
import { KETUK_TEJO } from './tejoAturan';
import type { GameState } from './state';
import { bermalam } from './tas';
import { segarkanBadan } from './tenaga';
import { HARI_PENENTUAN, sekaliSehari } from './timbangan';

// Pergantian hari dan aturan pulang malam. Tanpa Three.js.
export const JAM = { bangun: 6.5, pamit: 15, dipanggil: 17.5, magrib: 17.75, khawatir: 19, dicari: 20.5, ngantuk: 23 };
/** Potongan uang jajan kalau harus dijemput. */
export const DENDA = 500;
export type Kejadian = 'dipanggil' | 'khawatir' | 'dicari' | 'dijemput' | 'tertidur';

/** Farel mulai boleh naik motor sesudah misi sepeda tamat. */
export const bolehMotor = (s: GameState) => 'utangYanto' in s.tamat;

/** Boleh di luar sampai malam: sudah pamit, atau sedang menjalankan misi malam. */
export const berizin = (s: GameState) => s.izin || berizinMalam(s);

/** Semua yang terjadi sejak jam `dari` sampai `s.hour`. Bobotnya langsung masuk; yang harus ditampilkan dikembalikan. */
export function lewatJam(s: GameState, dari: number, diRumah: boolean): Kejadian[] {
  const lewat = (j: number) => dari < j && s.hour >= j, k: Kejadian[] = [], keluyuran = !diRumah && !berizin(s);
  if (lewat(JAM.dipanggil) && keluyuran) k.push('dipanggil');
  if (lewat(JAM.magrib) && diRumah) sekaliSehari(s, 'pulangMagrib', 1);
  if (lewat(JAM.khawatir) && keluyuran) { if (sekaliSehari(s, 'pulangTelat', -1)) s.terlambat++; k.push('khawatir'); }
  if (lewat(JAM.dicari) && keluyuran) k.push('dicari');
  if (lewat(JAM.ngantuk)) k.push(keluyuran ? 'dijemput' : 'tertidur');
  return k;
}
/** Memilih bersembunyi waktu dicari. */
export const sembunyi = (s: GameState) => void sekaliSehari(s, 'sembunyi', -2);

/**
 * Tidur sampai pagi. Tanggal cerita hanya maju kalau misi utama hari itu sudah beres, jadi cerita tidak bisa terlewat.
 * Batas tindakan kecil mengikuti tanggal cerita, bukan jumlah tidur.
 */
export function akhiriHari(s: GameState): { maju: boolean; kabar: Kabar[] } {
  const maju = !belumBeres(s).length;
  s.hour = JAM.bangun; s.izin = false; bermalam(s); segarkanBadan(s); s.hariIni = s.hariIni.filter((q) => q !== KETUK_TEJO); // harinya diulang: jemurannya digantung lagi, pintunya belum diketuk
  if (maju) { s.buku[s.day] = kalimatMalam(s); s.day++; s.hariIni = []; if (s.day === HARI_PENENTUAN) s.timbanganPenentuan = s.timbangan; }
  return { maju, kabar: segarkan(s) };
}
