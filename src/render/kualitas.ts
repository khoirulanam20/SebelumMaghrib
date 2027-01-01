/** Tingkat kualitas grafis. Tanpa Three.js. */
export type Tingkat = 'irit' | 'rendah' | 'sedang' | 'tinggi';
export interface Kualitas {
  /** Olah warna layar, tepinya yang sedikit redup, dan tinggi gambar pendar dalam piksel (0 = mati). */ efek: boolean; tepi: boolean; pendar: number;
  /** Contoh per piksel untuk menghaluskan tepi benda, 0 = mati. Tanpa efek layar, browser yang menentukan banyaknya. */ halus: number;
  /** Ukuran peta bayangan (0 = bulatan di bawah kaki saja), dan seberapa jauh dari Farel bayangannya jatuh, dalam meter. */ bayangan: number; luas: number;
  /** Lampu malam menerangi sekitarnya, dan yang terdekat membuat bayangan. */ sinar: boolean; lampu: boolean;
  rasioPiksel: number; /** Ukuran gambar pantulan air dibanding layar, 0 = hanya langit dan tepiannya, dan digambar tiap berapa gambar layar. */ pantul: number; selang: number;
  /** Jarak pandang dalam meter; di atas nol berarti hemat: kabut lebih dekat. 0 = penuh. */ pandang: number;
  /** Pengali jarak pergantian ke versi sederhana: tokoh dan kendaraan, lalu rumah, tanaman, dan perabot. */ dekat: number; benda: number;
  /** Bagian rumput yang digambar, 0 sampai 1. */ rumput: number;
  /** Pohon di luar batas peta: 0 = hanya yang menempel di pagarnya, 1 = sampai bukit pertama, 2 = semua. */ luar: number;
  /** Udara: 0 = bening, 1 = kabut pagi di sawah dan kali serta kerucut cahaya lampu, 2 = ditambah berkas sinar matahari. */ udara: number;
  /** Suasana sinematik: udara keemasan, awan tipis, daun menyala, dan cahaya yang lebih tegas (render/suasana.ts). */ suasana: boolean;
  /** Genteng, seng, ubin, kayu, dan semen timbul dan berkilap sendiri-sendiri. */ permukaan: boolean;
  /** Warga yang lebih jauh dari `jauh` meter dari kamera hanya digerakkan tiap `jeda` detik. */ jauh: number; jeda: number;
}

export const KUALITAS: Record<Tingkat, Kualitas> = {
  irit: { efek: false, tepi: false, pendar: 0, halus: 4, bayangan: 0, luas: 0, sinar: false, lampu: false, rasioPiksel: 0.75, pantul: 0, selang: 3, udara: 0, suasana: true, permukaan: false, pandang: 90, dekat: 0.62, benda: 0.62, rumput: 1, luar: 0, jauh: 14, jeda: 1 / 12 },
  rendah: { efek: false, tepi: false, pendar: 0, halus: 4, bayangan: 1024, luas: 18, sinar: false, lampu: false, rasioPiksel: 1, pantul: 0, selang: 3, udara: 0, suasana: true, permukaan: false, pandang: 150, dekat: 0.75, benda: 0.75, rumput: 1, luar: 1, jauh: 18, jeda: 1 / 20 },
  sedang: { efek: true, tepi: true, pendar: 270, halus: 4, bayangan: 2048, luas: 36, sinar: true, lampu: false, rasioPiksel: 1.5, pantul: 0.35, selang: 3, udara: 1, suasana: true, permukaan: true, pandang: 0, dekat: 1, benda: 1, rumput: 1, luar: 2, jauh: 28, jeda: 1 / 30 },
  tinggi: { efek: true, tepi: true, pendar: 540, halus: 4, bayangan: 4096, luas: 60, sinar: true, lampu: true, rasioPiksel: 2, pantul: 0.6, selang: 2, udara: 2, suasana: true, permukaan: true, pandang: 0, dekat: 1.6, benda: 1.6, rumput: 1, luar: 2, jauh: Infinity, jeda: 0 },
};
/** Nama dan satu kalimat penjelasannya di Setelan. */
export const NAMA_TINGKAT: Record<Tingkat, [nama: string, arti: string]> = {
  irit: ['Irit', 'Paling ringan, untuk HP lemah. Pemandangan jauh tertutup kabut.'],
  rendah: ['Rendah', 'Ringan. Ada bayangan matahari di dekatmu, dan yang jauh berkabut.'],
  sedang: ['Sedang', 'Pemandangan penuh sampai ke gunung, dan lampu berpendar saat malam.'],
  tinggi: ['Tinggi', 'Paling bagus dan paling berat. Bayangan tajam sampai jauh.'],
};

/** Satu baris setelan lanjutan. Tiap pilihan mengganti sebagian isi tingkatnya; kata pertamanya yang disimpan. */
export interface Baris { id: string; nama: string; arti?: string; opsi: [kode: string, nama: string, isi: Partial<Kualitas>][] }
/** Isi tiap tingkat harus cocok dengan salah satu pilihan di setiap baris. */
export const LANJUTAN: [kelompok: string, baris: Baris[]][] = [
  ['Dunia', [
    { id: 'pandang', nama: 'Jarak pandang', opsi: [['dekat', 'Dekat', { pandang: 90 }], ['sedang', 'Sedang', { pandang: 150 }], ['penuh', 'Penuh', { pandang: 0 }]] },
    { id: 'luar', nama: 'Luar kampung', arti: 'Yang lewat jarak pandang tetap tertutup kabut.', opsi: [['gunung', 'Gunung saja', { luar: 0 }], ['sebagian', 'Sebagian', { luar: 1 }], ['penuh', 'Penuh', { luar: 2 }]] },
    { id: 'benda', nama: 'Detail benda', opsi: [['irit', 'Irit', { benda: 0.62 }], ['rendah', 'Rendah', { benda: 0.75 }], ['sedang', 'Sedang', { benda: 1 }], ['tinggi', 'Tinggi', { benda: 1.6 }]] },
    { id: 'tokoh', nama: 'Detail tokoh', arti: 'Termasuk seberapa halus gerak warga yang jauh.', opsi: [['irit', 'Irit', { dekat: 0.62, jauh: 14, jeda: 1 / 12 }], ['rendah', 'Rendah', { dekat: 0.75, jauh: 18, jeda: 1 / 20 }], ['sedang', 'Sedang', { dekat: 1, jauh: 28, jeda: 1 / 30 }], ['tinggi', 'Tinggi', { dekat: 1.6, jauh: Infinity, jeda: 0 }]] },
    { id: 'permukaan', nama: 'Permukaan benda', arti: 'Genteng, seng, ubin, dan kayu menangkap cahaya dengan cara yang berbeda.', opsi: [['rata', 'Rata', { permukaan: false }], ['timbul', 'Timbul', { permukaan: true }]] },
    { id: 'rumput', nama: 'Rumput', opsi: [['sedikit', 'Sedikit', { rumput: 0.3 }], ['sedang', 'Sedang', { rumput: 0.6 }], ['penuh', 'Penuh', { rumput: 1 }]] },
  ]],
  ['Cahaya dan efek', [
    { id: 'bayangan', nama: 'Bayangan', opsi: [['bulatan', 'Bulatan', { bayangan: 0, luas: 0 }], ['rendah', 'Rendah', { bayangan: 1024, luas: 18 }], ['sedang', 'Sedang', { bayangan: 2048, luas: 36 }], ['tinggi', 'Tinggi', { bayangan: 4096, luas: 60 }]] },
    { id: 'lampu', nama: 'Cahaya lampu malam', arti: 'Terlihat saat malam, di dekat warung dan pasar.', opsi: [['mati', 'Mati', { sinar: false, lampu: false }], ['nyala', 'Nyala', { sinar: true, lampu: false }], ['bayangan', 'Dengan bayangan', { sinar: true, lampu: true }]] },
    { id: 'pantul', nama: 'Pantulan air', opsi: [['langit', 'Langit saja', { pantul: 0, selang: 3 }], ['rendah', 'Rendah', { pantul: 0.35, selang: 3 }], ['tinggi', 'Tinggi', { pantul: 0.6, selang: 2 }]] },
    { id: 'suasana', nama: 'Suasana sinematik', arti: 'Udara keemasan pagi dan sore, awan tipis, dan daun yang menyala.', opsi: [['mati', 'Mati', { suasana: false }], ['nyala', 'Nyala', { suasana: true }]] },
    { id: 'udara', nama: 'Kabut dan berkas cahaya', arti: 'Kabut pagi di sawah, cahaya di bawah lampu, dan sinar matahari pagi dan sore.', opsi: [['mati', 'Mati', { udara: 0 }], ['kabut', 'Kabut dan lampu', { udara: 1 }], ['penuh', 'Dengan sinar matahari', { udara: 2 }]] },
    { id: 'pendar', nama: 'Pendar cahaya', opsi: [['mati', 'Mati', { pendar: 0 }], ['rendah', 'Rendah', { pendar: 270 }], ['tinggi', 'Tinggi', { pendar: 540 }]] },
    { id: 'warna', nama: 'Olah warna', opsi: [['mati', 'Mati', { efek: false }], ['nyala', 'Nyala', { efek: true }]] },
    { id: 'tepi', nama: 'Tepi gelap layar', opsi: [['mati', 'Mati', { tepi: false }], ['nyala', 'Nyala', { tepi: true }]] },
    { id: 'halus', nama: 'Penghalus tepi', opsi: [['mati', 'Mati', { halus: 0 }], ['2', '2 kali', { halus: 2 }], ['4', '4 kali', { halus: 4 }]] },
  ]],
];
const BARIS = LANJUTAN.flatMap(([, b]) => b);
/** Yang diubah pemain dari tingkatnya: id baris ke kode pilihan. Kosong = tingkatnya apa adanya. */
export type Khusus = Record<string, string>;
/** Kode pilihan bawaan sebuah tingkat. */
export const bawaanBaris = (b: Baris, t: Tingkat) => b.opsi.find(([, , isi]) => (Object.keys(isi) as (keyof Kualitas)[]).every((k) => isi[k] === KUALITAS[t][k]))![0];
/** Buang yang tidak dikenal dan yang sama dengan bawaan tingkatnya. */
export function rapikan(t: Tingkat, d: unknown): Khusus {
  const isi = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>, k: Khusus = {};
  for (const b of BARIS) { const v = Object.hasOwn(isi, b.id) ? isi[b.id] : null; if (v !== bawaanBaris(b, t) && b.opsi.some(([kode]) => kode === v)) k[b.id] = v as string; } return k;
}
export const adaKhusus = (k: Khusus) => Object.keys(k).length > 0;
/** Isi tingkat sesudah perubahan pemain. */
export const rakit = (t: Tingkat, k: Khusus): Kualitas => Object.assign({}, KUALITAS[t], ...BARIS.map((b) => b.opsi.find(([kode]) => kode === k[b.id])?.[2]));
/** "Sedang", atau "Khusus dari Sedang (Bayangan: Tinggi)". */
export const sebutGrafis = (t: Tingkat, k: Khusus) => (adaKhusus(k) ? `Khusus dari ${NAMA_TINGKAT[t][0]} (${BARIS.filter((b) => k[b.id]).map((b) => `${b.nama}: ${b.opsi.find(([kode]) => kode === k[b.id])![1]}`).join(', ')})` : NAMA_TINGKAT[t][0]);

/** Keadaan yang sedang berlaku. `aktif` = jarak pandangnya dibatasi, `mata` = letak kamera. `adegan` = cutscene sedang berjalan. `cermin` = ukuran pantulan air yang sedang digambar, 0 = gambar biasa. */
export const hemat = { tingkat: 'sedang' as Tingkat, aktif: false, pandang: Infinity, dekat: 1, benda: 1, rumput: 1, luar: 2, jauh: Infinity, jeda: 0, udara: 1, suasana: true, mata: { x: 0, z: 0 }, adegan: false, cermin: 0 };
export function aturHemat(tingkat: Tingkat, k: Kualitas = KUALITAS[tingkat]) { Object.assign(hemat, { tingkat, aktif: k.pandang > 0, pandang: k.pandang || Infinity, dekat: k.dekat, benda: k.benda, rumput: k.rumput, luar: k.luar, jauh: k.jauh, jeda: k.jeda, udara: k.udara, suasana: k.suasana }); }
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
