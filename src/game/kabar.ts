import type { GameState } from './state';
import { condong, type Condong } from './timbangan';

// Kabar tentang Farel. Yang melihat langsung tahu; yang lain baru tahu setelah ceritanya sampai. Tanpa Three.js.
export interface Berita {
  /** Kejadiannya. Satu kejadian hanya dicatat sekali. */
  apa: string; arah: Condong; hari: number; jam: number;
  /** Ada yang melihat. Kalau tidak, kabarnya baru bocor esok paginya. */
  saksi: boolean;
  /** Yang sudah tahu. */
  tahu: string[];
}
/** Kabar hanya menyebar selama orang keluar rumah: jam 7 sampai 17. */
const BUKA = 7, TUTUP = 17, SEHARI = TUTUP - BUKA;
/** Orang terakhir mendengarnya setelah sekian jam bergaul, kira-kira dua hari. */
const RATA = 19;
const siang = (jam: number) => Math.max(0, Math.min(SEHARI, jam - BUKA));
/** Giliran mendengar, 0 sampai 1. Tetap untuk tiap orang. */
export const giliran = (siapa: string) => { let h = 2166136261; for (let i = 0; i < siapa.length; i++) h = Math.imul(h ^ siapa.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export function catatKabar(s: GameState, apa: string, arah: Condong, saksi: string[] = [], hari = s.day, jam = s.hour) {
  if (!s.kabar.some((k) => k.apa === apa)) s.kabar.push({ apa, arah, hari, jam, saksi: saksi.length > 0, tahu: [...saksi] });
}
/** Yang terjadi di markas ikut jadi kabar. Permen yang diambil sudah dicatat saat kejadian; sisanya, dan simpanan lama, dicatat di sini. */
function kabarMarkas(s: GameState) {
  if (!('markas' in s.tamat)) return;
  const arah = s.pilih['markas.tantangan'] === 'tolak' || s.pilih['markas.permen'] === 'tolak' ? 'jujur' : s.pilih['markas.permen'] === 'ambil' ? 'geng' : null;
  if (arah) catatKabar(s, 'markas', arah, [], s.tamat.markas, TUTUP);
}
/** Sudah sampaikah kabarnya ke orang ini? Yang sudah tahu tidak lupa lagi. */
export function sampai(s: GameState, k: Berita, siapa: string): boolean {
  if (k.tahu.includes(siapa)) return true;
  const lewat = k.saksi ? (s.day - k.hari) * SEHARI + siang(s.hour) - siang(k.jam) : (s.day - k.hari - 1) * SEHARI + siang(s.hour);
  if (lewat < 1 + giliran(siapa) * RATA) return false;
  k.tahu.push(siapa); return true;
}
/** Bagaimana orang ini memperlakukan Farel: nama baiknya kalau sudah jelas, kalau belum, kabar terakhir yang sampai kepadanya. */
export function sikap(s: GameState, siapa: string): Condong {
  const c = condong(s); if (c !== 'seimbang') return c;
  kabarMarkas(s); for (let i = s.kabar.length - 1; i >= 0; i--) if (sampai(s, s.kabar[i], siapa)) return s.kabar[i].arah;
  return 'seimbang';
}
