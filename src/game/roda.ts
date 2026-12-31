import { PERMEN_TOPLES, bukuDibawa, permenTitipan } from './cerita';
import { belDiTas } from './sampingan';
import { rupiah, type GameState } from './state';

// Isi Roda Mainan dan aturannya. Tanpa Three.js. Tampilannya di ui/roda.ts, bendanya di tangan di pegangan.ts.

/** `bukuUtang` dan `bekal` tidak dipegang terus: begitu dipilih, bukunya langsung dibaca dan jajannya langsung dimakan. */
export type Pegang = 'kosong' | 'kelereng' | 'jagung' | 'senter' | 'bukuUtang' | 'permen' | 'bel' | 'mobil' | 'bekal';
/** Letak tiap mainan di roda selalu sama, supaya tangan pemain hafal arahnya. null = mainan yang belum ada. */
export const LETAK_RODA: (Pegang | null)[] = ['kosong', 'kelereng', 'jagung', 'senter', 'bukuUtang', 'permen', 'bel', 'bekal'];
/** Mobil balap menempati tempat bel. Selama belnya masih di tas, ia pindah ke tempat lain yang kosong. */
const TEMPAT_MOBIL: Pegang[] = ['bel', 'permen', 'bukuUtang', 'jagung', 'bekal', 'senter', 'kelereng'];
const isiTempat = (s: GameState, n: Pegang | null) => (s.mainan && n === TEMPAT_MOBIL.find((q) => !punya(s, q)) ? 'mobil' : n);
/** Senter mulai berguna sejak jam ini sampai pagi. */
const GELAP = 17.25, TERANG = 5.75;

export interface Keadaan { /** Di dalam ruangan. */ dalam: boolean; sepeda: boolean; /** Tangannya memegang jajanan. */ makan: boolean }
export interface IsiRoda { id: Pegang; nama: string; jumlah: number; /** Kenapa belum bisa dipilih. */ alasan: string | null }

export const punya = (s: GameState, n: Pegang) => (n === 'kosong' ? true : n === 'kelereng' ? s.kelereng > 0 && 'temanPertama' in s.tamat : n === 'jagung' ? s.jagung > 0 : n === 'bukuUtang' ? bukuDibawa(s) : n === 'permen' ? s.permen > 0 || permenTitipan(s) : n === 'bel' ? belDiTas(s) : n === 'mobil' ? s.mainan : n === 'bekal' ? s.bekal.length > 0 : s.senter);
/** Punya sesuatu untuk dipilih selain tangan kosong. */
export const adaMainan = (s: GameState) => LETAK_RODA.some((q) => { const n = isiTempat(s, q); return n && n !== 'kosong' && punya(s, n); });
const NAMA: Record<Pegang, string> = { kosong: 'Tangan kosong', kelereng: 'Kelereng', jagung: 'Jagung', senter: 'Senter', bukuUtang: 'Buku utang Mbah', permen: 'Permen', bel: 'Bel kuno', mobil: 'Mobil balap', bekal: 'Jajanan' };
export function alasan(s: GameState, n: Pegang, k: Keadaan): string | null {
  if (n === 'kosong') return null;
  if (k.sepeda) return 'Turun dulu'; if (k.makan) return 'Habiskan dulu jajannya';
  if (n === 'jagung' && k.dalam) return 'Nanti Mbah yang nyapu';
  if (n === 'senter' && k.dalam) return 'Di sini terang'; if (n === 'senter' && s.hour < GELAP && s.hour > TERANG) return 'Masih terang';
  return null;
}
/** Delapan bagian roda. null = belum dimiliki. */
export const isiRoda = (s: GameState, k: Keadaan): (IsiRoda | null)[] => LETAK_RODA.map((q) => { const n = isiTempat(s, q); return n && punya(s, n) ? { id: n, nama: NAMA[n], jumlah: n === 'kelereng' ? s.kelereng : n === 'jagung' ? s.jagung : n === 'permen' ? s.permen + (permenTitipan(s) ? PERMEN_TOPLES : 0) : n === 'bekal' ? s.bekal.length : 0, alasan: alasan(s, n, k) } : null; });
/** Bagian roda yang ditunjuk, searah jarum jam dari atas. -1 = masih di tengah. */
export const ditunjuk = (x: number, y: number, mati = 22) => (Math.hypot(x, y) < mati ? -1 : (Math.round((Math.atan2(x, -y) / (2 * Math.PI)) * LETAK_RODA.length) + LETAK_RODA.length) % LETAK_RODA.length);
export const jamDanUang = (s: GameState) => `${String(Math.floor(s.hour)).padStart(2, '0')}.${String(Math.floor((s.hour % 1) * 6) * 10).padStart(2, '0')} · ${rupiah(s.money)}`;
