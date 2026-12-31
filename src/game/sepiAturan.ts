import { PUSAT, diTapak, type P2 } from '../world/layout';
import { LETAK, hadap, type Tempat } from './tokoh';

// Hari 6: Pak RT berkeliling, dan Farel menunggu waktu yang sepi. Aturannya saja, tanpa Three.js.
const B = PUSAT.balai, S = PUSAT.sd, db = (u: number, v: number) => diTapak(B, u, v), ds = (u: number, v: number) => diTapak(S, u, v);
/** Belum sepi kalau ada orang sedekat ini dari Pak RT (m), dan sedekat apa Farel harus berdiri untuk bicara. */
export const SEPI = 8, BICARA = 2.8;
/** Pak RT menunggu di perhentian berikutnya selama Farel lebih jauh dari ini (m). */
export const DEKAT = 14;
/** Farel sudah meninggalkan tempat itu. Dimulai lagi waktu ia kembali. */
export const PERGI = 50;
/** Orang yang kebetulan lewat tidak dihitung lagi sesudah Pak RT berdiri selama ini di samping balai (detik). */
export const SABAR = 12;
export interface Henti { nama: string; di: Tempat; /** Lama ia berhenti selama Farel ada di dekatnya (detik). */ lama: number }
export const HENTI: Henti[] = [
  { nama: 'halaman balai', di: { ...LETAK.balai, yaw: B.rot }, lama: 13 },
  { nama: 'pohon beringin', di: hadap(db(9.6, 3.6), db(9, 8)), lama: 21 },
  { nama: 'depan SD', di: hadap(ds(5.2, 6.6), ds(1, 6.3)), lama: 24 },
  { nama: 'samping balai', di: LETAK.sampingBalai, lama: 24 },
];
export const SAMPING = 3;
/** Sesudah sekian kali ke samping balai, ia tidak berkeliling lagi. Jadi yang sabar pasti dapat waktunya. */
export const PUTARAN = 2;
/** Yang ikut meramaikan: seorang ibu yang mampir ke beringin, dan dua anak yang main bola di depan SD. */
const TEMU = db(10.9, 4.6);
export const IBU = { rumah: hadap(db(26.5, 6.6), TEMU), temu: hadap(TEMU, HENTI[1].di) };
const pasang = (a: P2, b: P2): [Tempat, Tempat] => [hadap(a, b), hadap(b, a)];
export const ANAK = { dekat: pasang(ds(2.6, 6.2), ds(0.4, 6.4)), jauh: pasang(ds(-4.6, 6.2), ds(-6.2, 6)) };
/** Bolanya menggelinding jauh pada detik ini sejak Pak RT berhenti di depan SD, lalu dibawa kembali. */
export const BOLA_JAUH: [number, number] = [7, 18];
export const anakJauh = (h: number, diam: boolean, t: number) => h === 2 && diam && t >= BOLA_JAUH[0] && t < BOLA_JAUH[1];

export const sepi = (rt: P2, orang: Iterable<P2>) => { for (const q of orang) if (Math.hypot(q.x - rt.x, q.z - rt.z) < SEPI) return false; return true; };

/** Giliran Pak RT berkeliling. Mulai saat ia baru meninggalkan halaman balai. */
export class Keliling {
  h = 1; jalan = true; /** Lama ia sudah berhenti di sini, dan lamanya berjalan ke sini. */ t = 0; private kali = 0;
  get henti() { return HENTI[this.h]; }
  /** Ia tidak pergi lagi dari sini. */
  get menetap() { return this.h === SAMPING && !this.jalan && this.kali >= PUTARAN; }
  /** `sampai` = badannya sudah di perhentiannya. `dekat` = Farel mengikutinya. Mengembalikan true kalau ia baru berangkat lagi. */
  langkah(dt: number, sampai: boolean, dekat: boolean): boolean {
    if (this.jalan) { this.t += dt; if (sampai) { this.jalan = false; this.t = 0; if (this.h === SAMPING) this.kali++; } return false; }
    if (dekat) this.t += dt; if (this.menetap || this.t < this.henti.lama) return false;
    this.berangkat(); return true;
  }
  /** Pindah ke perhentian berikutnya, juga waktu ditagih di tempat ramai. */
  berangkat() { if (this.menetap) return; this.h = (this.h + 1) % HENTI.length; this.jalan = true; this.t = 0; }
}
