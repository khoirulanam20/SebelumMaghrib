// Dua permainan di gimbot Farel: menyusun balok dan menembak pesawat. Tanpa Three.js dan tanpa layar, supaya bisa diuji.

export interface Pencet { kiri: boolean; kanan: boolean; atas: boolean; bawah: boolean; a: boolean; b: boolean }
export const KOSONG: Pencet = { kiri: false, kanan: false, atas: false, bawah: false, a: false, b: false };
/** Yang baru terjadi, untuk bunyinya. */
export type Bunyi = 'geser' | 'putar' | 'jatuh' | 'baris' | 'empat' | 'tembak' | 'kena' | 'meledak' | 'naik' | 'kalah';
export interface Permainan { nilai: number; level: number; kalah: boolean; bunyi: Bunyi[]; langkah(dt: number, p: Pencet): void }

// ---------- menyusun balok ----------
export const LEBAR = 10, TINGGI = 18;
/** Tujuh bentuk, tiap bentuk empat kotak di petak `n` x `n`. */
export const BENTUK: { n: number; isi: [number, number][] }[] = [
  { n: 4, isi: [[0, 1], [1, 1], [2, 1], [3, 1]] }, { n: 2, isi: [[0, 0], [1, 0], [0, 1], [1, 1]] }, { n: 3, isi: [[1, 0], [0, 1], [1, 1], [2, 1]] }, { n: 3, isi: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { n: 3, isi: [[0, 0], [1, 0], [1, 1], [2, 1]] }, { n: 3, isi: [[0, 0], [0, 1], [1, 1], [2, 1]] }, { n: 3, isi: [[2, 0], [0, 1], [1, 1], [2, 1]] },
];
const HADIAH = [0, 40, 100, 300, 1200];
/** Ditahan selama ini dulu sebelum bergeser terus, lalu tiap segini (detik). */
const TAHAN = 0.19, ULANG = 0.055, TURUN = 0.045, BERKEDIP = 0.34;
export class SusunBalok implements Permainan {
  nilai = 0; baris = 0; kalah = false; bunyi: Bunyi[] = []; papan: number[][] = Array.from({ length: TINGGI }, () => new Array<number>(LEBAR).fill(0));
  kini = { b: 0, putar: 0, x: 3, y: 0 }; lanjut = 0; /** Baris penuh yang sedang berkedip. */ penuh: number[] = []; kedip = 0;
  private kantong: number[] = []; private lalu: Pencet = KOSONG; private t = 0; private geser = 0; private tahanBawah = true;
  constructor(private acak: () => number = Math.random) { this.lanjut = this.ambil(); this.muncul(); }
  get level() { return Math.floor(this.baris / 10); }
  /** Lama turun satu petak. */ get jeda() { return Math.max(0.06, 0.8 * 0.84 ** this.level); }
  private ambil() { if (!this.kantong.length) { this.kantong = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(this.acak() * (i + 1)), q = this.kantong[i]; this.kantong[i] = this.kantong[j]; this.kantong[j] = q; } } return this.kantong.pop()!; }
  private muncul() { const b = this.lanjut; this.lanjut = this.ambil(); this.kini = { b, putar: 0, x: Math.floor((LEBAR - BENTUK[b].n) / 2), y: b === 0 ? -1 : 0 }; this.t = 0; this.tahanBawah = true; if (!this.muat(this.kini)) { this.kalah = true; this.bunyi.push('kalah'); } }
  /** Empat kotak dari balok di `q`. */
  kotak(q = this.kini): [number, number][] { const { n, isi } = BENTUK[q.b]; return isi.map(([x, y]) => { for (let i = 0; i < q.putar; i++) [x, y] = [n - 1 - y, x]; return [q.x + x, q.y + y]; }); }
  private muat(q: SusunBalok['kini']) { return this.kotak(q).every(([x, y]) => x >= 0 && x < LEBAR && y < TINGGI && (y < 0 || !this.papan[y][x])); }
  private coba(d: Partial<SusunBalok['kini']>) { const q = { ...this.kini, ...d }; if (!this.muat(q)) return false; this.kini = q; return true; }
  langkah(dt: number, p: Pencet) {
    if (this.kalah) return; const baru = (k: keyof Pencet) => p[k] && !this.lalu[k], k = this.kini;
    if (this.penuh.length) { this.lalu = p; if ((this.kedip -= dt) <= 0) { for (const y of this.penuh) { this.papan.splice(y, 1); this.papan.unshift(new Array<number>(LEBAR).fill(0)); } this.penuh = []; this.muncul(); } return; }
    if (baru('a') || baru('atas') || baru('b')) { const putar = (k.putar + (baru('b') ? 3 : 1)) % 4; if ([0, -1, 1, -2, 2].some((g) => this.coba({ putar, x: k.x + g }))) this.bunyi.push('putar'); } // di tepi dinding baloknya bergeser dulu
    const arah = +p.kanan - +p.kiri; if (arah && (baru('kiri') || baru('kanan'))) { this.geser = TAHAN; if (this.coba({ x: this.kini.x + arah })) this.bunyi.push('geser'); } else if (arah) { this.geser -= dt; while (this.geser <= 0) { this.geser += ULANG; if (!this.coba({ x: this.kini.x + arah })) break; } }
    if (!p.bawah) this.tahanBawah = false; const cepat = p.bawah && !this.tahanBawah; // tombol yang masih ditahan dari balok sebelumnya tidak menjatuhkan yang baru
    this.lalu = p; this.t += dt; const j = cepat ? Math.min(TURUN, this.jeda) : this.jeda; while (this.t >= j && !this.kalah && !this.penuh.length) { this.t -= j; if (this.coba({ y: this.kini.y + 1 })) { if (cepat) this.nilai++; } else { this.tempel(); break; } }
  }
  private tempel() {
    for (const [x, y] of this.kotak()) if (y >= 0) this.papan[y][x] = this.kini.b + 1; this.penuh = this.papan.flatMap((r, y) => (r.every(Boolean) ? [y] : [])); const n = this.penuh.length; if (!n) { this.bunyi.push('jatuh'); return this.muncul(); }
    const lv = this.level; this.nilai += HADIAH[n] * (lv + 1); this.baris += n; this.kedip = BERKEDIP; this.bunyi.push(n === 4 ? 'empat' : 'baris'); if (this.level > lv) this.bunyi.push('naik');
  }
}

// ---------- menembak pesawat ----------
export const L_LAYAR = 160, T_LAYAR = 144, KAPAL_Y = 130, KOLOM = 7, BARIS = 4;
export interface Musuh { x: number; y: number; jenis: number }
/** Satu benteng: tujuh kali empat petak berukuran dua titik. */
export interface Benteng { x: number; y: number; petak: boolean[] }
const buatBenteng = (): Benteng[] => [18, 57, 96, 135].map((x) => ({ x: x - 7, y: 112, petak: Array.from({ length: 28 }, (_, i) => !(i > 20 && i % 7 > 1 && i % 7 < 5)) }));
export class PerangAngkasa implements Permainan {
  nilai = 0; gelombang = 1; kalah = false; bunyi: Bunyi[] = []; nyawa = 3; x = L_LAYAR / 2; musuh: Musuh[] = []; peluru: { x: number; y: number }[] = []; bom: { x: number; y: number }[] = []; benteng = buatBenteng(); ledakan: { x: number; y: number; t: number }[] = [];
  /** Pesawat bonus yang lewat di atas. */ bonus: { x: number; v: number } | null = null; /** Baru tertembak: berkedip dan kebal sebentar. */ kebal = 0; kaki = 0;
  private arah = 1; private t = 0; private isi = 0; private nantiBonus = 14; private lalu: Pencet = KOSONG;
  constructor(private acak: () => number = Math.random) { this.susun(); }
  get level() { return this.gelombang; }
  private susun() { const turun = Math.min(4, this.gelombang - 1) * 5; this.musuh = []; for (let b = 0; b < BARIS; b++) for (let k = 0; k < KOLOM; k++) this.musuh.push({ x: 20 + k * 16, y: 26 + turun + b * 12, jenis: b === 0 ? 2 : b === 1 ? 1 : 0 }); this.arah = 1; this.t = 0; this.bom = []; this.peluru = []; }
  /** Lama satu langkah barisannya: makin sedikit makin cepat. */ get jeda() { return Math.max(0.035, (0.07 + 0.62 * (this.musuh.length / (KOLOM * BARIS))) * 0.88 ** (this.gelombang - 1)); }
  private kenaBenteng(q: { x: number; y: number }) { for (const b of this.benteng) { const i = Math.floor((q.x - b.x) / 2), j = Math.floor((q.y - b.y) / 2); if (i >= 0 && i < 7 && j >= 0 && j < 4 && b.petak[j * 7 + i]) { b.petak[j * 7 + i] = false; for (const d of [-1, 1]) if (i + d >= 0 && i + d < 7 && this.acak() < 0.4) b.petak[j * 7 + i + d] = false; return true; } } return false; }
  langkah(dt: number, p: Pencet) {
    if (this.kalah) return; this.ledakan = this.ledakan.filter((q) => (q.t -= dt) > 0); this.kebal = Math.max(0, this.kebal - dt); this.isi = Math.max(0, this.isi - dt);
    this.x = Math.max(8, Math.min(L_LAYAR - 8, this.x + (+p.kanan - +p.kiri) * 74 * dt)); if ((p.a || p.b || p.atas) && !this.isi && this.peluru.length < 2) { this.isi = this.lalu.a || this.lalu.b || this.lalu.atas ? 0.42 : 0.2; this.peluru.push({ x: this.x, y: KAPAL_Y - 6 }); this.bunyi.push('tembak'); } this.lalu = p;
    for (const q of this.peluru) q.y -= 150 * dt; for (const q of this.bom) q.y += (48 + this.gelombang * 5) * dt;
    this.peluru = this.peluru.filter((q) => {
      if (q.y < 12 || this.kenaBenteng(q)) return false; const b = this.bonus; if (b && Math.abs(q.x - b.x) < 8 && q.y < 21) { this.nilai += 100; this.ledakan.push({ x: b.x, y: 17, t: 0.3 }); this.bonus = null; this.bunyi.push('meledak'); return false; }
      const i = this.musuh.findIndex((m) => Math.abs(m.x - q.x) < 6 && Math.abs(m.y - q.y) < 5); if (i < 0) return true; const m = this.musuh[i]; this.nilai += (m.jenis + 1) * 10; this.ledakan.push({ x: m.x, y: m.y, t: 0.22 }); this.musuh.splice(i, 1); this.bunyi.push('kena'); return false;
    });
    this.bom = this.bom.filter((q) => { if (q.y > KAPAL_Y + 8 || this.kenaBenteng(q)) return false; if (this.kebal || Math.abs(q.x - this.x) > 7 || q.y < KAPAL_Y - 4) return true; this.tertembak(); return false; }); if (this.kalah) return;
    if (this.bonus) { this.bonus.x += this.bonus.v * dt; if (this.bonus.x < -10 || this.bonus.x > L_LAYAR + 10) this.bonus = null; } else if ((this.nantiBonus -= dt) <= 0) { this.nantiBonus = 16 + this.acak() * 12; const kiri = this.acak() < 0.5; this.bonus = { x: kiri ? -8 : L_LAYAR + 8, v: kiri ? 34 : -34 }; }
    if (!this.musuh.length) { this.gelombang++; this.nilai += 50; this.benteng = buatBenteng(); this.susun(); this.bunyi.push('naik'); return; }
    if ((this.t += dt) < this.jeda) return; this.t = 0; this.kaki ^= 1; const tepi = this.musuh.some((m) => (this.arah > 0 ? m.x > L_LAYAR - 12 : m.x < 12)); if (tepi) { this.arah *= -1; for (const m of this.musuh) m.y += 5; } else for (const m of this.musuh) m.x += this.arah * 3;
    if (this.musuh.some((m) => m.y > 108)) for (const b of this.benteng) for (const m of this.musuh) if (Math.abs(m.x - b.x - 7) < 13 && m.y > 108) b.petak.fill(false);
    if (this.musuh.some((m) => m.y > KAPAL_Y - 7)) { this.kalah = true; this.bunyi.push('kalah'); return; }
    if (this.bom.length < 2 + Math.min(3, this.gelombang) && this.acak() < 0.3) { const k = this.musuh[Math.floor(this.acak() * this.musuh.length)], m = this.musuh.filter((q) => Math.abs(q.x - k.x) < 4).reduce((a, b) => (b.y > a.y ? b : a)); this.bom.push({ x: m.x, y: m.y + 5 }); } // yang paling depan yang menembak
  }
  private tertembak() { this.nyawa--; this.ledakan.push({ x: this.x, y: KAPAL_Y, t: 0.5 }); this.bunyi.push('meledak'); this.bom = []; if (this.nyawa <= 0) { this.kalah = true; this.bunyi.push('kalah'); } else { this.kebal = 2; this.x = L_LAYAR / 2; } }
}
