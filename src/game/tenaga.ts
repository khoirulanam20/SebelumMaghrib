import type { NamaJajan } from '../world/gerobak';
import type { GameState } from './state';
import { pulihSenang } from './senang';

// Perut dan tenaga Farel, dan jam makan di rumah Mbah. Tanpa Three.js.

/** Lama lari dari tenaga penuh sampai habis, dan lama pulihnya kalau diam (detik). */
export const TAHAN_LARI = 25, PULIH = 12;
/** Mengebut naik sepeda dan berjalan di air tidak seberat berlari. */
const RINGAN = 0.6;
/** Perut penuh habis dalam sekian jam di game: kira-kira dari bangun sampai mengantuk. */
export const PERUT_JAM = 16;
/** Sesudah habis, tenaganya harus terisi sampai sini dulu sebelum bisa lari lagi. Dan batas bawahnya selama permainan misi. */
export const BOLEH_LARI = 0.25, LANTAI = 0.12;
const PANAS: [number, number] = [11, 14];

const jepit = (v: number) => Math.max(0, Math.min(1, v));
export interface Gerak {
  /** Berlari, atau mengebut naik sepeda. */ lari: boolean; sepeda: boolean; /** Berjalan di air. */ air: boolean; jalan: boolean; duduk: boolean; /** Di dalam rumah. */ teduh: boolean;
  /** Cutscene atau mengikuti orang: tenaganya tidak berkurang. */ aman: boolean; /** Permainan misi: tidak bisa sampai habis. */ misi: boolean;
}
/** Siang terik dan Farel belum minum. */
export const kepanasan = (s: GameState, teduh: boolean) => !teduh && !s.minum && s.hour >= PANAS[0] && s.hour < PANAS[1];
/** Satu langkah waktu. Mengembalikan true tepat saat tenaganya habis. */
export function pakaiTenaga(s: GameState, dt: number, g: Gerak): boolean {
  const kerja = g.lari ? (g.sepeda ? RINGAN : 1) : g.air && g.jalan ? RINGAN : 0;
  if (kerja && !g.aman) {
    s.tenaga = Math.max(g.misi ? Math.min(s.tenaga, LANTAI) : 0, s.tenaga - (dt / TAHAN_LARI) * kerja * (kepanasan(s, g.teduh) ? 1.25 : 1));
    if (s.tenaga <= 0 && !s.lelah) return (s.lelah = true);
  } else s.tenaga = jepit(s.tenaga + (dt / PULIH) * (g.duduk ? 2 : 1) * (s.perut <= 0 ? 0.5 : 1) * pulihSenang(s));
  if (g.misi) { s.lelah = false; s.tenaga = Math.max(s.tenaga, LANTAI); } else if (s.tenaga >= BOLEH_LARI) s.lelah = false;
  return false;
}
/** Perut berkurang mengikuti jam. Mengembalikan true tepat saat kosong. */
export function lapar(s: GameState, jam: number): boolean { const ada = s.perut > 0; s.perut = jepit(s.perut - jam / PERUT_JAM); return ada && s.perut <= 0; }

/** Isi satu porsi jajanan: [perut, tenaga]. */
export const GIZI: Record<NamaJajan, [perut: number, tenaga: number]> = {
  bakso: [0.5, 0.1], siomay: [0.3, 0.1], telurGulung: [0.3, 0.1], cilok: [0.15, 0.1], esLilin: [0, 0.6], esKrim: [0, 0.6], gulali: [0, 0.3],
};
/** Menelan `bagian` dari satu porsi. Yang dingin sekalian menghilangkan haus. */
export function telan(s: GameState, n: NamaJajan, bagian: number) {
  const [p, t] = GIZI[n]; s.perut = jepit(s.perut + p * bagian); s.tenaga = jepit(s.tenaga + t * bagian); if (n === 'esLilin' || n === 'esKrim') s.minum = true;
}
/** Bangun pagi: badannya penuh lagi, dan rasa senangnya kembali paling sedikit separuh. */
export function segarkanBadan(s: GameState) { s.perut = s.tenaga = 1; s.lelah = s.minum = false; s.makan = ''; s.senang = Math.max(s.senang, 0.5); }

// ---------- makan di rumah Mbah ----------
export type Makan = 'sarapan' | 'siang' | 'malam';
const JAM_MAKAN: Record<Makan, [mulai: number, sampai: number]> = { sarapan: [6.5, 8], siang: [11.5, 13.5], malam: [18, 20] };
/** Kalau pulang telat, nasinya dihangatkan lagi dan masih ada sampai jam ini. */
const DIHANGATKAN = 21;
export const NAMA_MAKAN: Record<Makan, string> = { sarapan: 'Sarapan', siang: 'Makan siang', malam: 'Makan malam' };
export const dihangatkan = (s: GameState) => s.hariIni.includes('pulangTelat');
/** Makanan yang sedang tersaji di meja. null = di luar jam makan, atau sudah dimakan. */
export function waktuMakan(s: GameState): Makan | null {
  for (const [m, [a, b]] of Object.entries(JAM_MAKAN) as [Makan, [number, number]][]) if (s.hour >= a && s.hour < (m === 'malam' && (dihangatkan(s) || s.misi.utangBuTejo === 'bukuDitutup') ? DIHANGATKAN : b) && !s.makan.includes(m[0] + m[1])) return m;
  return null;
}
/** Mbah ikut duduk: pagi sebelum membuka warung, dan setiap malam. */
export const bersamaMbah = (s: GameState, m: Makan) => m === 'malam' || (m === 'sarapan' && s.hour < 7);
export function habiskan(s: GameState, m: Makan) { s.makan += m[0] + m[1]; s.perut = s.tenaga = 1; s.lelah = false; s.minum = true; }
