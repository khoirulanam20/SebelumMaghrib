// Aturan membetulkan dan belajar naik sepeda Bapak. Tanpa Three.js. Semuanya selalu maju, jadi tidak ada yang bisa macet.

// ---------- pompa ----------
/** Tarikan penuh sampai bannya keras. */
export const POMPAAN = 8;
/** Lama gagang naik dan turun waktu bannya kosong (detik), dan tambahannya waktu hampir penuh. */
const NAIK = 0.5, TURUN = 0.32, BERAT = 0.4;
/** Tarikan yang lebih pendek dari ini terhitung buru-buru. Sebanyak SABAR kali berturut-turut, pentilnya mendesis. */
const PENDEK = 0.4, SABAR = 3, DESIS = 0.3;
export class Pompa {
  /** Gagangnya: 0 = di bawah, 1 = ditarik penuh. */ tarik = 0; /** Udara di dalam ban, dalam jumlah tarikan. */ isi = 0; private puncak = 0; private naik = false; private buru = 0;
  get penuh() { return this.isi >= POMPAAN; }
  /** 0 = kempis, 1 = keras. */ get keras() { return Math.min(1, this.isi / POMPAAN); }
  /** Dipanggil tiap frame. Hasilnya kejadian yang perlu berbunyi: 'tarik' saat gagang mulai naik, 'tekan' saat mulai turun, 'desis' saat angin keluar dari pentil. */
  langkah(dt: number, tahan: boolean): 'tarik' | 'tekan' | 'desis' | null {
    if (this.penuh && !tahan && this.tarik <= 0) return null; const berat = 1 + this.keras * BERAT;
    if (tahan && !this.penuh) { const mulai = !this.naik; if (mulai) { this.naik = true; this.puncak = this.tarik; } this.tarik = Math.min(1, this.tarik + (dt / NAIK) / berat); return mulai ? 'tarik' : null; }
    let hasil: 'tekan' | 'desis' | null = null;
    if (this.naik) { this.naik = false; const pendek = this.tarik - this.puncak < PENDEK && this.tarik < 0.9; this.buru = pendek ? this.buru + 1 : 0; hasil = 'tekan'; if (this.buru >= SABAR) { this.buru = 0; this.isi = Math.max(0, this.isi - DESIS); hasil = 'desis'; } }
    const turun = Math.min(this.tarik, (dt / TURUN) / berat); this.tarik -= turun; if (this.tarik < 1e-6) this.tarik = 0; this.isi = Math.min(POMPAAN, this.isi + turun); if (POMPAAN - this.isi < 0.05) this.isi = POMPAAN; return hasil;
  }
}

// ---------- rantai ----------
/** Putaran pedal (radian) sampai rantainya masuk semua ke gir, dan laju yang membuatnya lepas lagi (radian per detik). */
export const PUTARAN = 7.5, TERLALU_CEPAT = 3.6;
/** Laju terbesar dari tombol, dan seberapa cepat tercapainya. Menahan tombol terus akhirnya terlalu cepat. */
const TOMBOL = 4.2, GAS = 1.7, LEPAS = 1.6;
export class Rantai {
  /** Laju pedal (radian per detik) dan bagian yang sudah masuk gir (0..1). */ laju = 0; masuk = 0;
  get terpasang() { return this.masuk >= 1; }
  /** `tombol` = seberapa jauh A/D atau joystick ditekan (0..1). `geser` = laju dari geseran mouse atau jari (radian per detik). Mengembalikan true kalau rantainya lepas lagi. */
  langkah(dt: number, tombol: number, geser: number) {
    const tuju = Math.max(tombol * TOMBOL, geser); this.laju = tuju > this.laju ? Math.min(tuju, this.laju + dt * (geser > tombol * TOMBOL ? 14 : GAS)) : Math.max(tuju, this.laju - dt * 5);
    if (this.terpasang) return false; if (this.laju > TERLALU_CEPAT) { this.laju = 0.5; this.masuk = Math.max(0, this.masuk - LEPAS / PUTARAN); return true; }
    this.masuk = Math.min(1, this.masuk + (this.laju * dt) / PUTARAN); return false;
  }
}

// ---------- belajar naik ----------
export const BAGIAN = ['naik', 'kayuh', 'belok', 'rem'] as const;
export type Bagian = (typeof BAGIAN)[number];
/** Garis kapur di Gang Melati. Mulainya di depan rumah, menghadap ke timur. Berhentinya menghadap ke barat, arah Mas Yanto kabur: ia datang dari belakang dan menyalip. */
export const KAPUR = { mulai: { x: -19.9, z: -34.6 }, garis: { x: -11, z0: -35.5, z1: -32.5 }, /** Lengkungan putar baliknya, menjauh dari selokan. */ putar: { x: -10.6, z: -33.95, r: 1.25 }, /** Kotak tempat berhenti, sebelum polisi tidur di x -14. */ kotak: { x0: -17.5, x1: -14.9, z0: -33.9, z1: -32.3 } };
/** Jatuh sebanyak ini, berhentinya cukup di dekat Rizky. */
export const JATUH_CUKUP = 3; const DEKAT_RIZKY = 3.6;
/** Keadaan Farel saat ini. `yaw` 0 = selatan, +π/2 = timur. */
export interface Pengayuh { x: number; z: number; yaw: number; laju: number; naik: boolean }
const dalamKotak = (q: { x: number; z: number }, m = 0.25) => { const k = KAPUR.kotak; return q.x > k.x0 - m && q.x < k.x1 + m && q.z > k.z0 - m && q.z < k.z1 + m; };
/** Bagian berikutnya, atau 'bisa' kalau semuanya beres. */
export function lanjutBelajar(b: Bagian, q: Pengayuh, jatuh: number, rizky: { x: number; z: number }): Bagian | 'bisa' {
  if (!q.naik) return b; if (b === 'naik') return 'kayuh'; if (b === 'kayuh') return q.x > KAPUR.garis.x ? 'belok' : b;
  if (b === 'belok') return Math.sin(q.yaw) < -0.72 && q.x > KAPUR.garis.x - 6 ? 'rem' : b;
  return Math.abs(q.laju) < 0.2 && (dalamKotak(q) || (jatuh >= JATUH_CUKUP && Math.hypot(q.x - rizky.x, q.z - rizky.z) < DEKAT_RIZKY)) ? 'bisa' : b;
}
