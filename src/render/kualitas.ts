/** Tingkat kualitas grafis. Tanpa Three.js. */
export type Tingkat = 'rendah' | 'sedang' | 'tinggi';
/** `pendar` = tinggi gambar pendar dalam piksel, `bayangan` = ukuran peta bayangan; 0 berarti mati. */
export interface Kualitas { efek: boolean; pendar: number; bayangan: number; rasioPiksel: number }

export const KUALITAS: Record<Tingkat, Kualitas> = {
  rendah: { efek: false, pendar: 0, bayangan: 0, rasioPiksel: 1 },
  sedang: { efek: true, pendar: 270, bayangan: 2048, rasioPiksel: 1.75 },
  tinggi: { efek: true, pendar: 540, bayangan: 2048, rasioPiksel: 1.75 },
};
const URUT: Tingkat[] = ['rendah', 'sedang', 'tinggi'];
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
    if (this.sebelum && rata > this.sebelum.rata * 0.9) { this.selesai = true; this.ganti(this.sebelum.tingkat); return; }
    this.sebelum = null;
    const i = URUT.indexOf(tingkat); if (rata < LAMBAT || i === 0) return;
    this.sebelum = { tingkat, rata }; this.lewati = 1; this.ganti(URUT[i - 1]);
  }
}
