import type { Player } from '../actors/player';
import type { NamaKlip } from '../actors/gerak';
import type { Mood } from '../actors/wardrobe';
import { radio, suaraDialog } from '../core/audio';
import type { Hud } from '../ui/hud';
import { Pemeran, bacaan, type Titik } from './pemeran';
import type { Orang } from './kegiatan/jenis';
import { pilihKalimat } from './pilihan';
import type { GameState } from './state';

// Menyapa dan obrolan kecil: orangnya langsung bicara, permainan tidak berhenti, dan Farel tetap bisa berjalan.
/** Satu giliran. `teks` kosong = hanya gerakan, tanpa kata. */
export interface Giliran { siapa: string; teks?: string; klip?: NamaKlip; mood?: Mood; /** Kepalanya menoleh menjauhi Farel. */ paling?: boolean; /** Dijalankan saat gilirannya mulai. */ saat?: () => void }
export type Lawan = Orang & { wait?: number; duduk?: number; tempel?: unknown; /** Tempat Farel berdiri saat bicara dengannya, misalnya di depan meja warung. */ bicara?: { x: number; z: number } };
/** Obrolan berhenti sendiri kalau Farel sudah sejauh ini (m). */
const JAUH = 6, JEDA = 0.35, LAMA_RADIO = 9;
const batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Sapaan {
  private main = new Map<string, { n: Lawan; m: Pemeran; /** Tulisan namanya, tetap sepanjang obrolan ini. */ nama: string }>(); private farel: Pemeran; private antre: Giliran[] = []; private kini: Giliran | null = null; private t = 0; private lama = 0; private jeda = 0; private sisaRadio = 0;
  /** Berapa kali seseorang sudah disapa hari ini, supaya jawabannya tidak selalu sama. */
  private kali = new Map<string, number>(); private hari = 0;
  constructor(private a: { farel: Player; hud: Hud; /** Tulisan nama untuk `siapa`, yang sendirinya tetap dipakai mencari orangnya. */ nama?: (siapa: string, n: Lawan) => string }) { this.farel = new Pemeran('Farel', a.farel.char, null); }
  private jual = false; /** Jual beli sedang berlangsung: tombolnya dikunci sampai obrolannya selesai. */ get berjual() { return this.jual && this.aktif; }
  get aktif() { return this.main.size > 0; }
  punya(n: Lawan) { for (const q of this.main.values()) if (q.n === n) return true; return false; }
  /** Jawaban berikutnya untuk orang ini, dari kumpulan kalimat `kunci`. Sesudah beberapa kalimat sekali hanya mengangguk, lalu mulai lagi. */
  pilih(s: GameState, nama: string, kunci: string, kalimat: string[]): Giliran {
    if (s.day !== this.hari) { this.hari = s.day; this.kali.clear(); }
    const k = this.kali.get(nama) ?? 0, n = Math.min(3, kalimat.length); this.kali.set(nama, k + 1); const teks = k % (n + 1) < n ? pilihKalimat(s, kunci, kalimat) : null;
    return teks ? { siapa: nama, teks, mood: 'senang' } : { siapa: nama, klip: 'angguk', mood: 'senang' };
  }
  mulai(orang: Record<string, Lawan>, giliran: Giliran[], lambai = true, jual = false) {
    this.tutup(); this.jual = jual; for (const [nama, n] of Object.entries(orang)) this.main.set(nama, { n, m: new Pemeran(nama, n.c, n), nama: this.a.nama?.(nama, n) ?? nama });
    // Farel menoleh dan melambai dulu, kecuali ia memang menyapa dengan kata
    void suaraDialog.siap(giliran.map((q) => q.teks)); this.antre = [...giliran]; this.jeda = giliran[0]?.siapa === 'Farel' ? 0 : 0.45; this.farel.mood = 'senang'; if (this.bisa && lambai) this.farel.main('lambai');
  }
  /** Radio di markas menyala sebentar. */
  nyalakanRadio() { this.sisaRadio = LAMA_RADIO; }
  private get bisa() { return !this.a.farel.riding && !this.a.farel.aksi; }
  /** `bebas` = pemain sedang bisa bergerak dan tidak ada dialog, kegiatan, atau adegan. */
  update(dt: number, bebas: boolean) {
    if (this.sisaRadio > 0) { this.sisaRadio = bebas ? this.sisaRadio - dt : 0; radio.atur(this.sisaRadio > 0 ? 0.5 * Math.min(1, this.sisaRadio) : 0); }
    if (!this.aktif) return; const f = this.a.farel.pos;
    if (!bebas || [...this.main.values()].every(({ n }) => n.pergi || Math.min(Math.hypot(n.x - f.x, n.z - f.z), n.bicara ? Math.hypot(n.bicara.x - f.x, n.bicara.z - f.z) + 2 : 99) > JAUH)) return this.tutup();
    for (const { n } of this.main.values()) if (n.wait !== undefined) n.wait = Math.max(n.wait, 0.4); // yang sedang berjalan berhenti sebentar
    const k = this.kini;
    if (k) {
      this.t += dt; const sisa = k.teks ? suaraDialog.sisa() : null; if (sisa !== null) this.lama = Math.min(this.t + sisa, suaraDialog.lama(bacaan(k.teks!)) + 1);
      if (this.t < this.lama) return; if (k.teks) this.a.hud.gumam(null); this.kini = null; this.jeda = JEDA; return;
    }
    if ((this.jeda -= dt) > 0) return; const q = this.antre.shift(); if (!q) return this.tutup();
    q.saat?.(); if (!this.aktif) return; this.kini = q; this.t = 0; this.lama = q.teks ? bacaan(q.teks) : 1.4; const m = q.siapa === 'Farel' ? this.farel : this.main.get(q.siapa)?.m;
    if (m) { m.mood = q.mood ?? 'biasa'; if (q.klip) m.main(q.klip); } if (q.teks) this.a.hud.gumam(this.main.get(q.siapa)?.nama ?? q.siapa, q.teks, 30);
  }
  /** Kepala, mulut, dan tangan. Dipanggil setelah semua badan digerakkan. */
  akhir(dt: number) {
    if (!this.aktif) return; const { char, pos, speed } = this.a.farel, k = this.kini, sisa = suaraDialog.sisa(), keras = sisa === null ? batas(0.45 + 0.75 * Math.sin(this.t * 17) * Math.sin(this.t * 5.3), 0, 1) : suaraDialog.keras();
    const suara = (nama: string) => (k?.teks && k.siapa === nama ? keras : -1), titik = (q: Titik, ke: Parameters<Pemeran['rig']['kepala']>[0]) => (typeof q !== 'string' ? ke.set(q[0], q[1], q[2]) : (this.main.get(q)?.m.rig ?? char).kepala(ke));
    for (const [nama, { n, m }] of this.main) if (n.c.root.visible) { const p = k?.paling && k.siapa === nama, a = Math.atan2(pos.x - n.x, pos.z - n.z) + 1.9; m.lihat = p ? [n.x + Math.sin(a) * 4, pos.y + 1.2, n.z + Math.cos(a) * 4] : 'Farel'; m.update(dt, suara(nama), titik, true, pos, !!(n.duduk || n.tempel)); }
    if (!this.bisa) return;
    const lawan = k && k.siapa !== 'Farel' ? k.siapa : [...this.main.keys()][0]; this.farel.lihat = lawan; this.farel.update(dt, suara('Farel'), titik, true, pos, speed > 0.2);
  }
  tutup() {
    if (!this.aktif) return; if (this.kini?.teks) this.a.hud.gumam(null); this.kini = null; this.antre = [];
    for (const { n } of this.main.values()) n.c.usaiEkspresi(); this.main.clear(); this.a.farel.char.usaiEkspresi(); this.farel.main(null);
  }
}
