import type { Hud } from '../ui/hud';
import { halamanTambahan } from '../ui/bukuTulis';
import { halamanTazos } from '../ui/halamanTazos';
import { LayarChiki, type LayarDunia } from '../ui/layarChiki';
import { LayarTukar } from '../ui/layarTukar';
import type { Npc } from './game';
import { aduTazos } from './kegiatan/aduTazos';
import type { Buat } from './kegiatan/jenis';
import type { GameState } from './state';
import { PASANG, banyakDobel, bisaAdu, pasangAdu, sudahTukar, type TemanTazos } from './tazosAturan';
import type { Keranjang } from './warungAturan';
import { LayangDunia, type TuanLayang } from './layangDunia';
import type { Peristiwa } from './senang';

// Mainan kecil di sela cerita: chiki berhadiah, tazos, dan layang-layang (layangDunia.ts). Semuanya menunggu sampai orang dan tempatnya tidak dipakai misi.

export interface TuanSelingan extends TuanLayang {
  s: GameState; hud: Hud; orang(n: string): Npc | undefined;
  /** Orangnya sedang bebas mengerjakan kesehariannya. */ leluasa(t: TemanTazos): boolean;
  /** Dunia berhenti untuk layar ini. */ layar(buat: () => LayarDunia): void;
  /** Mulai satu kegiatan di luar misi. */ main(k: Buat, usai: (hasil?: string) => void): void;
  /** Kerjakan sesudah dialognya tertutup. */ nanti(fn: () => void): void;
  senangkan(p: Peristiwa): void; periksa(): void;
}
const AJAK: Record<TemanTazos, string> = { Rizky: 'Eh, kepingmu dobel? Aku juga bawa, nih.', Nabila: 'Kepingmu mana? Aku punya yang bagus.', Dafa: 'Punyaku langka semua. Mau lihat?' };
export class Selingan {
  private layang: LayangDunia;
  constructor(private d: TuanSelingan) { this.layang = new LayangDunia(d); halamanTambahan('Keping gambar', halamanTazos, { gambar: 'kelereng', urutan: 2 }); }
  /** Tiap frame selama Farel di luar rumah. */
  update(dt: number, bebas: boolean, sibuk: boolean) { this.layang.update(dt, bebas, sibuk); }
  /** Sesudah membayar di warung. */
  beli(k: Keranjang) { if (k.chiki) this.d.nanti(() => this.d.hud.ask('', k.chiki! > 1 ? `Ada ${k.chiki} bungkus Kriuk di tanganmu.` : 'Kriuknya bunyi klotak waktu digoyang.', [{ text: 'Buka sekarang', run: () => this.d.nanti(() => this.chiki()) }, { text: 'Simpan dulu', run: () => {} }])); }
  chiki() { if (this.d.s.chiki) this.d.layar(() => new LayarChiki(this.d.s)); }
  /** Teman yang disapa: kalau Farel punya tazos dobel, ditawari tukar dan adu dulu. */
  ajak(t: TemanTazos, biasa: () => void) {
    const { s, hud } = this.d; if (!banyakDobel(s) || !this.d.leluasa(t)) return biasa(); const n = this.d.orang(t)!, adu = bisaAdu(s, t) && !n.tempel && !n.duduk, tukar = !sudahTukar(s, t); if (!adu && !tukar) return biasa();
    hud.ask(t, AJAK[t], [...(tukar ? [{ text: 'Tukar keping', run: () => this.d.nanti(() => this.tukar(t)) }] : []), ...(adu ? [{ text: `Adu tepuk keping (pasang ${Math.min(PASANG, banyakDobel(s))})`, run: () => this.d.nanti(() => this.adu(t)) }] : []), { text: 'Ngobrol aja', run: () => this.d.nanti(biasa) }]);
  }
  private tukar(t: TemanTazos) { if (banyakDobel(this.d.s)) this.d.layar(() => new LayarTukar(this.d.s, t, (q) => { if (!q) return; this.d.senangkan('mainBareng'); this.d.hud.toast(`${q.nama} jadi punyamu`, 3); })); }
  private adu(t: TemanTazos) { if (!this.d.leluasa(t)) return; const q = pasangAdu(this.d.s, t, Math.random); if (q) this.d.main(aduTazos(t, q), (h) => { this.d.senangkan(h === 'menang' ? 'menang' : h === 'kalah' ? 'kalah' : 'mainBareng'); this.d.periksa(); }); }
}
