/** Tingkat kualitas grafis. Tanpa Three.js. */
export type Tingkat = 'irit' | 'rendah' | 'sedang' | 'tinggi';
/** `pendar` = tinggi gambar pendar dalam piksel, `bayangan` = ukuran peta bayangan; 0 berarti mati. `pandang` = jarak pandang dalam meter; di atas nol berarti hemat: kabut lebih dekat, benda jauh lebih cepat disederhanakan, lampu malam tidak menerangi sekitarnya. */
export interface Kualitas { efek: boolean; pendar: number; bayangan: number; rasioPiksel: number; pandang: number }

export const KUALITAS: Record<Tingkat, Kualitas> = {
  irit: { efek: false, pendar: 0, bayangan: 0, rasioPiksel: 1, pandang: 90 },
  rendah: { efek: false, pendar: 0, bayangan: 0, rasioPiksel: 1.4, pandang: 150 },
  sedang: { efek: true, pendar: 270, bayangan: 2048, rasioPiksel: 1.75, pandang: 0 },
  tinggi: { efek: true, pendar: 540, bayangan: 2048, rasioPiksel: 1.75, pandang: 0 },
};
/** Keadaan hemat yang sedang berlaku. `dekat` = pengali jarak pergantian ke versi sederhana. */
export const hemat = { aktif: false, pandang: Infinity, dekat: 1 };
export function aturHemat(pandang: number) { hemat.aktif = pandang > 0; hemat.pandang = pandang || Infinity; hemat.dekat = pandang ? 0.55 : 1; }
const URUT: Tingkat[] = ['irit', 'rendah', 'sedang', 'tinggi'];
export const bacaTingkat = (s: string | null) => URUT.find((t) => t === s);

const JENDELA = 5, LAMBAT = 1 / 40;
/**
 * Turun satu tingkat kalau game terus lambat selama beberapa detik.
 * Kalau sesudah turun tidak lebih cepat, berarti bukan grafis penyebabnya (misalnya layar 30 Hz): tingkat semula dikembalikan dan penjagaan berhenti.
 */
export class Penjaga {
  private waktu = 0; private frame = 0; private lewati = 3; private sebelum: { tingkat: Tingkat; rata: number } | null = null; private selesai = false;
  constructor(private ganti: (t: Tingkat) => void) {}
  /** `dt` = detik sejak frame sebelumnya, tanpa dibatasi. */
  catat(dt: number, tingkat: Tingkat) {
    if (this.selesai || dt > 0.5) return; // tab baru dibuka lagi
    if (this.lewati > 0) { this.lewati -= dt; return; }
    this.waktu += dt; this.frame++;
    if (this.waktu < JENDELA) return;
    const rata = this.waktu / this.frame; this.waktu = this.frame = 0;
    if (this.sebelum && rata > this.sebelum.rata * 0.96) { this.selesai = true; this.ganti(this.sebelum.tingkat); return; }
    this.sebelum = null;
    const i = URUT.indexOf(tingkat); if (rata < LAMBAT || i === 0) return;
    this.sebelum = { tingkat, rata }; this.lewati = 1; this.ganti(URUT[i - 1]);
  }
}
