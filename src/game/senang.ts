import type { NamaKegiatan } from './misi';
import type { GameState } from './state';

// Rasa senang Farel. Tidak pernah menghukum: hanya mengubah cepatnya tenaga pulih dan cara jalannya. Tanpa Three.js.
/** Mulai terlihat riang, dan mulai terlihat murung. */
export const PENUH = 0.85, HABIS = 0.12;
/** Dari penuh sampai habis kalau sendirian terus (jam di game, kira-kira dua hari bangun), dan mulai terasa sepi sesudah selama ini. */
export const HABIS_JAM = 32, SEPI_JAM = 1;
/** Kejadian yang mudah diulang baru dihitung lagi sesudah selama ini (jam di game). */
const JEDA_JAM = 1;
/** Lama berayun sampai terasa menyenangkan (detik). */
const AYUN = 6;

export type Peristiwa = 'mainBareng' | 'menang' | 'kalah' | 'gol' | 'makanBareng' | 'beriAyam' | 'ayunan' | 'berbagi' | 'dimarahi' | 'jatuh';
export const NILAI: Record<Peristiwa, number> = { mainBareng: 0.15, menang: 0.2, kalah: -0.08, gol: 0.06, makanBareng: 0.15, beriAyam: 0.1, ayunan: 0.12, berbagi: 0.15, dimarahi: -0.15, jatuh: -0.06 };
const BERULANG: ReadonlySet<Peristiwa> = new Set(['gol', 'beriAyam', 'ayunan', 'jatuh']);
/** Catatan `hariIni` yang berarti Farel baru dimarahi: disambut Mbah sesudah pulang telat, ditegur Pak RT, diomeli sopir. */
const DIMARAHI = new Set(['disambut', 'rtMenegur', 'halangiJalan']);

/** Baru ada sesudah misi Anak Kota di hari 1. */
export const adaSenang = (s: GameState) => 'anakKota' in s.tamat;
export type Suasana = 'penuh' | 'habis' | null;
export const suasana = (s: GameState): Suasana => (!adaSenang(s) ? null : s.senang >= PENUH ? 'penuh' : s.senang <= HABIS ? 'habis' : null);
/** Pengali cepatnya tenaga pulih. */
export const pulihSenang = (s: GameState) => ({ penuh: 1.25, habis: 0.85, biasa: 1 })[suasana(s) ?? 'biasa'];
const ubah = (s: GameState, n: number) => { s.senang = Math.max(0, Math.min(1, s.senang + n)); };

/** Rasa sesudah satu kegiatan. `cerita` = bagian dari misi, jadi kalah kelereng di sana bukan kalah taruhan. `berdua` = ada teman di dekatnya. */
export function sesudahGiat(nama: NamaKegiatan | 'mainBola', hasil: string | undefined, cerita: boolean, berdua: boolean): Peristiwa | null {
  if (nama === 'latihan' || nama === 'tanding') return 'mainBareng';
  if (nama === 'mainBola') return hasil === 'menang' ? 'menang' : 'mainBareng'; // kalah pun tetap senang: tidak ada taruhannya
  if (nama === 'kelereng') return hasil === 'menang' ? 'menang' : cerita ? 'mainBareng' : 'kalah';
  if (nama === 'ayam') return 'beriAyam';
  return nama === 'pancing' && berdua ? 'mainBareng' : null;
}

export interface Sekarang { dt: number; /** Lama berlalu di game (jam). */ jam: number; /** Ada orang di dekat Farel. */ orang: boolean; berayun: boolean; jatuh: boolean }
export class Perasaan {
  private sepi = 0; private ayun = 0; private jatuh = false; private kapan = new Map<Peristiwa, number>(); private hari: string[] | null = null; private terbaca = 0;
  /** Ceritanya diganti: yang sudah tercatat hari ini bukan kejadian baru. */
  lupakan() { this.hari = null; this.sepi = this.ayun = 0; this.kapan.clear(); }
  /** Satu kejadian. Juga untuk yang datang dari luar, misalnya berbagi jajan. Mengembalikan false kalau tidak dihitung. */
  catat(s: GameState, p: Peristiwa): boolean {
    if (!adaSenang(s)) return false; const t = s.day * 24 + s.hour, lalu = this.kapan.get(p);
    if (BERULANG.has(p) && lalu !== undefined && t - lalu < JEDA_JAM && t >= lalu) return false;
    this.kapan.set(p, t); ubah(s, NILAI[p]); return true;
  }
  /** Dipanggil hanya selama pemain bebas, jadi tidak berubah selama cutscene. */
  langkah(s: GameState, k: Sekarang) {
    if (this.hari !== s.hariIni) { this.hari = s.hariIni; this.terbaca = s.hariIni.length; } // larik baru = hari baru atau simpanan lain
    for (; this.terbaca < s.hariIni.length; this.terbaca++) if (DIMARAHI.has(s.hariIni[this.terbaca])) this.catat(s, 'dimarahi');
    if (k.jatuh && !this.jatuh) this.catat(s, 'jatuh'); this.jatuh = k.jatuh;
    if (!k.berayun) this.ayun = 0; else if (this.ayun < AYUN && (this.ayun += k.dt) >= AYUN) this.catat(s, 'ayunan');
    this.sepi = k.orang ? 0 : this.sepi + k.jam; if (this.sepi > SEPI_JAM && adaSenang(s)) ubah(s, -k.jam / HABIS_JAM);
  }
}
