/** Tingkat kualitas grafis. Tanpa Three.js. */
export type Tingkat = 'irit' | 'rendah' | 'sedang' | 'tinggi';
export interface Kualitas {
  /** Olah warna layar, dan tinggi gambar pendar dalam piksel (0 = mati). */ efek: boolean; pendar: number;
  /** Ukuran peta bayangan (0 = bulatan di bawah kaki saja), dan seberapa jauh dari Farel bayangannya jatuh, dalam meter. */ bayangan: number; luas: number;
  /** Lampu terdekat membuat bayangan saat malam. */ lampu: boolean;
  rasioPiksel: number; /** Ukuran gambar pantulan air dibanding layar, 0 = hanya langit dan tepiannya. */ pantul: number;
  /** Jarak pandang dalam meter; di atas nol berarti hemat: kabut lebih dekat, dan lampu malam tidak menerangi sekitarnya. 0 = penuh. */ pandang: number;
  /** Pengali jarak pergantian ke versi sederhana. */ dekat: number;
  /** Pohon di luar batas peta: 0 = hanya yang menempel di pagarnya, 1 = sampai bukit pertama, 2 = semua. */ luar: number;
  /** Warga yang lebih jauh dari `jauh` meter dari kamera hanya digerakkan tiap `jeda` detik. */ jauh: number; jeda: number;
}

export const KUALITAS: Record<Tingkat, Kualitas> = {
  irit: { efek: false, pendar: 0, bayangan: 0, luas: 0, lampu: false, rasioPiksel: 0.75, pantul: 0, pandang: 90, dekat: 0.62, luar: 0, jauh: 14, jeda: 1 / 12 },
  rendah: { efek: false, pendar: 0, bayangan: 1024, luas: 18, lampu: false, rasioPiksel: 1, pantul: 0, pandang: 150, dekat: 0.75, luar: 1, jauh: 18, jeda: 1 / 20 },
  sedang: { efek: true, pendar: 270, bayangan: 2048, luas: 36, lampu: false, rasioPiksel: 1.5, pantul: 0.35, pandang: 0, dekat: 1, luar: 2, jauh: 28, jeda: 1 / 30 },
  tinggi: { efek: true, pendar: 540, bayangan: 4096, luas: 60, lampu: true, rasioPiksel: 2, pantul: 0.6, pandang: 0, dekat: 1.6, luar: 2, jauh: Infinity, jeda: 0 },
};
/** Nama dan satu kalimat penjelasannya di Setelan. */
export const NAMA_TINGKAT: Record<Tingkat, [nama: string, arti: string]> = {
  irit: ['Irit', 'Paling ringan, untuk HP lemah. Pemandangan jauh tertutup kabut.'],
  rendah: ['Rendah', 'Ringan. Ada bayangan matahari di dekatmu, dan yang jauh berkabut.'],
  sedang: ['Sedang', 'Pemandangan penuh sampai ke gunung, dan lampu berpendar saat malam.'],
  tinggi: ['Tinggi', 'Paling bagus dan paling berat. Bayangan tajam sampai jauh.'],
};
/** Keadaan yang sedang berlaku. `aktif` = jarak pandangnya dibatasi, `mata` = letak kamera. */
export const hemat = { tingkat: 'sedang' as Tingkat, aktif: false, pandang: Infinity, dekat: 1, luar: 2, jauh: Infinity, jeda: 0, mata: { x: 0, z: 0 } };
export function aturHemat(tingkat: Tingkat) { const k = KUALITAS[tingkat]; Object.assign(hemat, { tingkat, aktif: k.pandang > 0, pandang: k.pandang || Infinity, dekat: k.dekat, luar: k.luar, jauh: k.jauh, jeda: k.jeda }); }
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

/** Seberapa besar gambarnya dibanding penuh. Layar tetap sama; yang berkurang hanya ketajamannya. */
const LANGKAH = [1, 0.9, 0.8, 0.7];
/**
 * Ketajaman otomatis: gambarnya diperkecil sedikit demi sedikit kalau fps di bawah target, lalu dibesarkan lagi kalau sudah longgar.
 * Kalau diperkecil tidak menolong, penyebabnya bukan ukuran gambar, jadi dikembalikan dan dicoba lagi lebih lama kemudian.
 */
export class Ketajaman {
  /** Pengali ukuran gambar yang berlaku. */ get nilai() { return LANGKAH[this.i]; }
  /** Masih bisa diperkecil, jadi tingkat grafisnya belum perlu diturunkan. */ get longgar() { return this.i < LANGKAH.length - 1 && this.tahan <= 0; }
  private i = 0; private waktu = 0; private frame = 0; private lewati = 2; private tahan = 0; private naikSetelah = 8; private lama = 30; private tenang = 0; private coba: { rata: number; arah: 1 | -1 } | null = null;
  constructor(private ganti: () => void) {}
  ulang() { this.i = this.waktu = this.frame = this.tahan = this.tenang = 0; this.lewati = 2; this.naikSetelah = 8; this.lama = 30; this.coba = null; }
  private ke(i: number, rata: number) { this.coba = { rata, arah: i > this.i ? 1 : -1 }; this.i = i; this.lewati = 0.4; this.tenang = 0; this.ganti(); }
  /** `dt` = detik sejak gambar sebelumnya, tanpa dibatasi. */
  catat(dt: number, target: number) {
    if (dt > 0.5) return; // tab baru dibuka lagi
    if (this.lewati > 0) { this.lewati -= dt; return; }
    this.tahan -= dt; this.waktu += dt; this.frame++; if (this.waktu < 1.5) return;
    const rata = this.waktu / this.frame, lambat = rata > 1.08 / target, { coba } = this; this.waktu = this.frame = 0; this.coba = null;
    if (coba?.arah === 1 && rata > coba.rata * 0.97) { this.i--; this.tahan = this.lama; this.lama = Math.min(600, this.lama * 3); this.lewati = 0.4; this.ganti(); return; } // tidak menolong
    if (coba?.arah === -1 && lambat) { this.naikSetelah = Math.min(90, this.naikSetelah * 2); this.ke(this.i + 1, rata); return; } // ternyata belum kuat
    if (lambat) { this.tenang = 0; if (this.longgar) this.ke(this.i + 1, rata); return; }
    this.tenang += 1.5; if (this.i > 0 && this.tenang >= this.naikSetelah) this.ke(this.i - 1, rata);
  }
}
