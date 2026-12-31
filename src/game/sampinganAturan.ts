import type { P2 } from '../world/layout';
import { berjalan, MISI, langkah, maju, menungguHari, mulai, dibutuhkan, tugasKini, type Kabar } from './misi';
import { PINDAH_SESUDAH, SAMPINGAN, TEMUAN, TUNDA_SAMPINGAN, bertanda, tandai, tempatTemuan, terbukaTemuan, type Temuan } from './sampingan';
import type { GameState } from './state';

// Kapan side quest boleh ditawarkan, dan akibat dari menerima, menolak, atau membiarkannya. Tanpa Three.js.
/** Jeda antar panggilan (jam) dan paling banyak sehari. */
export const JEDA_PANGGIL = 1, PANGGIL_SEHARI = 2;
/** Sejauh ini (m) dari tujuan misi utama, tawarannya menunggu. */
const DEKAT = 25, HAMPIR = 0.75;
/** Langkah misi utama yang tidak boleh diganggu: sedang diantar, malam, hampir habis waktunya, atau tujuannya di sekitar sini. */
export function mendesak(s: GameState, di: P2): boolean {
  return berjalan(s).some((id) => {
    if (!MISI[id].bab || menungguHari(s, id)) return false; const l = langkah(s, id)!, tutup = !!l.sampai && s.hour >= l.sampai[0], mulai = Object.keys(MISI[id].langkah)[0] !== s.misi[id];
    if (mulai && !tutup && l.di(s) !== null) return true; /* sudah di tengah cerita: diselesaikan dulu, kecuali sedang disuruh main */ if ((l.jam ?? 0) > s.hour) return false;
    if (l.pandu || l.malam || (l.sampai && s.hour < l.sampai[0] && l.sampai[0] - s.hour < HAMPIR)) return true; const q = tugasKini(s, id).di; return !!q && Math.hypot(q.x - di.x, q.z - di.z) < DEKAT;
  });
}
/** Boleh ditawarkan sekarang. Satu side quest berjalan pada satu waktu. */
export const bolehTawar = (s: GameState, t: Temuan) => terbukaTemuan(s, t) && !TEMUAN.some((q) => q.id in s.misi) && !(t.tokoh && dibutuhkan(s, t.tokoh)) && !mendesak(s, tempatTemuan(s, t));
export const bolehPanggil = (s: GameState) => { const p = s.sampingan.panggil; return p.hari !== s.day || (p.kali < PANGGIL_SEHARI && s.hour - p.jam >= JEDA_PANGGIL); };
export function catatPanggil(s: GameState) { const p = s.sampingan.panggil; s.sampingan.panggil = { hari: s.day, kali: p.hari === s.day ? p.kali + 1 : 1, jam: s.hour }; }
export function catatDengar(s: GameState, id: string, n: 1 | 2) { s.sampingan.dengar[id] = Math.max(n, s.sampingan.dengar[id] ?? 0) as 1 | 2; }
export function terimaTemuan(s: GameState, t: Temuan): Kabar {
  catatDengar(s, t.id, 2); delete s.sampingan.tunda[t.id]; const k = mulai(s, t.id); if (t.id === 'mancingRizky' && tempatTemuan(s, t) !== t.tempat[0]) maju(s, t.id, 'jalanDua'); return k;
}
/** Tidak ada hukuman: orangnya mengerjakan yang lain, lalu muncul lagi. */
export function tolakTemuan(s: GameState, t: Temuan) { catatDengar(s, t.id, 2); s.sampingan.tunda[t.id] = s.day + TUNDA_SAMPINGAN; }
/** Sekali tiap berganti hari: yang lama tidak ditemukan pindah ke tempat yang lebih ramai, dan ikan yang dibawa pulang sudah diurus Mbah. */
export function harianSampingan(s: GameState) {
  const c = s.sampingan; for (const t of TEMUAN) {
    if (t.id in s.misi || t.id in s.tamat || !SAMPINGAN[t.id].buka(s)) continue; c.sejak[t.id] ??= s.day;
    if (!c.dengar[t.id] && s.day - c.sejak[t.id] >= PINDAH_SESUDAH && (c.ke[t.id] ?? 0) < t.tempat.length - 1) { c.ke[t.id] = (c.ke[t.id] ?? 0) + 1; c.sejak[t.id] = s.day; }
  }
}
/** Ikannya berpindah ke Mbah. Digoreng untuk makan malam berikutnya. */
export function serahkanIkan(s: GameState) { tandai(s, 'ikanDiMbah'); tandai(s, 'gorengSiMbah'); }
export const adaSiMbah = (s: GameState) => bertanda(s, 'gorengSiMbah');
