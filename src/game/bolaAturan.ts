import { FIELD, type P2 } from '../world/layout';
import { berjalan, langkah, tugasKini } from './misi';
import type { GameState } from './state';
import { LANTAI } from './tenaga';
import { BUBAR_BOLA, KELUAR } from './tokoh';

// Aturan main bola di luar cerita: kapan bisa, bentuk mainnya, pembagian tim, dan hasilnya. Tanpa Three.js.
/** Gol yang mengakhiri permainan, dan jatah menendang tiap orang di adu tendang. */
export const GOL_MENANG = 2, JATAH_TENDANG = 3;
/** Keluar sejauh ini dari garis lapangan = berhenti main (m). Masih cukup untuk mengejar bola yang keluar. */
export const BATAS_MAIN = 7;
/** Tenaga yang berkurang sesudah satu permainan. */
const CAPEK = 0.35;
/** Ajakan saat Farel lewat: jarak antara dua ajakan (detik), dan paling banyak sehari. */
export const JEDA_AJAK = 150, AJAK_SEHARI = 3;

/** Jauhnya sebuah titik dari garis lapangan (m). Negatif = di dalam. */
export const luarLapangan = (p: P2) => Math.max(Math.abs(p.x - FIELD.x) - FIELD.hw, Math.abs(p.z - FIELD.z) - FIELD.hd);
/** Ada langkah misi yang tujuannya atau tokohnya sedang di lapangan. */
export function lapanganDipakai(s: GameState): boolean {
  return berjalan(s).some((id) => { const { di } = tugasKini(s, id); return !!di && [di, ...Object.values(langkah(s, id)?.letak ?? {})].some((q) => !!q && luarLapangan(q) < 3); });
}
/** Anak-anak bermain di lapangan pada jam ini, dan Farel boleh ikut. */
export const jamMain = (s: GameState) => 'anakKota' in s.tamat && s.hour >= KELUAR && s.hour < BUBAR_BOLA;
export const bolehMain = (s: GameState, anak: number) => anak > 0 && jamMain(s) && !lapanganDipakai(s);

export type Bentuk = 'adu' | 'rebutan' | 'tim';
/** Bentuk mainnya menurut jumlah anak di lapangan, termasuk penjaga gawangnya. */
export const bentukMain = (anak: number): Bentuk | null => (anak < 1 ? null : anak === 1 ? 'adu' : anak === 2 ? 'rebutan' : 'tim');

export interface Tim<T> { kita: T; mereka: [T, T]; /** Penjaga gawang bambu; null = ia ikut berlari, jadi gawangnya kosong. */ timur: T | null; /** Penjaga gawang sandal. */ sandal: T | null; nonton: T[] }
/** Membagi tim untuk 2 lawan 2. `penjaga` = yang biasa di gawang bambu, `lain` = sisanya, `kecil` = yang didahulukan jadi kiper tim Farel. Kiper hanya ada kalau orangnya cukup. */
export function bagiTim<T>(penjaga: T, lain: T[], kecil: (q: T) => boolean, acak: () => number = Math.random): Tim<T> {
  const q = [...lain]; for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  if (q.length < 3) return { kita: q[0], mereka: [q[1], penjaga], timur: null, sandal: null, nonton: [] };
  let sandal: T | null = null; if (q.length > 3) { const i = q.findIndex(kecil); [sandal] = q.splice(i < 0 ? q.length - 1 : i, 1); }
  return { kita: q[0], mereka: [q[1], q[2]], timur: penjaga, sandal, nonton: q.slice(3) };
}
export const hasilSkor = (kita: number, mereka: number) => (kita > mereka ? 'menang' : kita < mereka ? 'kalah' : 'seri');
/** Sesudah satu permainan selesai. Tidak pernah sampai kelelahan. */
export function capekMain(s: GameState) { s.tenaga = Math.max(Math.min(s.tenaga, LANTAI), s.tenaga - CAPEK); }
/** Boleh mengajak lagi. `lalu` = lama sejak ajakan terakhir (detik). Sekalian dicatat untuk hari ini. */
export function bolehAjak(s: GameState, lalu: number): boolean {
  const n = s.hariIni.filter((q) => q.startsWith('diajakBola')).length; if (lalu < JEDA_AJAK || n >= AJAK_SEHARI || s.hariIni.includes('mainBola')) return false; s.hariIni.push(`diajakBola${n}`); return true;
}
