import type { GameState } from './state';
import { BATAS, arah } from './timbangan';

// Tanda honor: garis dengan penanda, di layar saat berubah dan di Buku Tulis. Angkanya tidak pernah ditampilkan. Tanpa Three.js.
/** Geseran terkecil di garis (persen), supaya satu poin pun terlihat. */
const TERLIHAT = 7;
/** Perubahan yang berdekatan selama ini (detik) digabung menjadi satu tanda. */
export const GABUNG = 0.6;

/** Letak penanda di garis, 0 (kiri) sampai 100 (kanan). Dekat tengah geserannya lebih terasa daripada di ujung. */
export const letakHonor = (n: number) => 50 + 50 * Math.sign(n) * Math.sqrt(Math.min(1, Math.abs(n) / BATAS));
/** Dari mana ke mana penandanya bergeser. */
export function geseran(dari: number, ke: number): [dari: number, ke: number] {
  let a = letakHonor(dari), b = letakHonor(ke); if (dari === ke) return [a, b];
  if (Math.abs(b - a) < TERLIHAT) a = b - Math.sign(ke - dari) * TERLIHAT;
  const luar = a < 0 ? -a : a > 100 ? 100 - a : 0; return [a + luar, b + luar];
}

/** Membandingkan timbangan dengan yang terakhir ditandai. Semua sumber perubahan ikut tanpa memberi tahu siapa pun. */
export class JejakHonor {
  private ditandai: number | null = null; private lalu = 0; private tenang = 0;
  /** Ceritanya diganti (dimuat, atau lompat misi): mulai dari nilainya yang sekarang. */
  lupakan() { this.ditandai = null; }
  /** `boleh` = tidak ada adegan, dialog, atau kegiatan. Mengembalikan geseran yang harus ditampilkan. */
  periksa(dt: number, n: number, boleh: boolean): [dari: number, ke: number] | null {
    if (this.ditandai === null) { this.ditandai = this.lalu = n; return null; }
    if (n !== this.lalu || !boleh) { this.lalu = n; this.tenang = 0; return null; }
    if (n === this.ditandai || (this.tenang += dt) < GABUNG) return null;
    const q = geseran(this.ditandai, n); this.ditandai = n; return q;
  }
}

/** Pandangan orang menurut Farel, untuk Buku Tulis. Hanya keadaan sekarang. */
export function kataHonor(s: GameState): string {
  const n = s.timbangan, c = arah(n);
  if (c === 'jujur') return n > 60 ? 'Orang-orang percaya sama aku. Rasanya enak, tapi harus dijaga.' : 'Kayaknya orang-orang mulai suka kalau aku lewat.';
  if (c === 'geng') return n < -60 ? 'Kalau aku datang, orang-orang langsung diam. Aku pura-pura nggak lihat.' : 'Ada yang bisik-bisik waktu aku lewat. Aku pura-pura nggak dengar.';
  return 'Orang-orang belum tahu aku ini anak yang kayak gimana. Aku juga belum.';
}
