import type { Player } from '../actors/player';
import { sfx } from '../core/audio';
import type { Hud } from '../ui/hud';
import { resolveCircle } from '../world/collision';
import { HOUSES, diTapak, type P2 } from '../world/layout';
import type { AjakMain } from './ajakMain';
import type { Npc } from './game';
import { JANJI } from './janji';
import { ACARA, TULISAN, kataAjak, kataMau, type Acara, type Teman } from './ketukAturan';
import { KETUK_LAGI, PAMIT, SUDAH_JAUH, TUNGGU_TAMU, hariTamu, jamTamu, kataTamu, kataTolakTamu, pilihTamu } from './ketukLanjutAturan';
import type { Giliran, Sapaan } from './sapaan';
import type { GameState } from './state';
import { hadap, type Tempat } from './tokoh';

// Teman mengetuk rumah Mbah selagi Farel di dalam. Ia berdiri di teras, memanggil, lalu menunggu. Dibuka atau dibiarkan, terserah Farel.
export interface DuniaTamu {
  s: GameState; hud: Hud; player: Player; sapaan: Sapaan; ajak: AjakMain; orang(t: Teman): Npc; /** Farel di dalam rumah Mbah. */ dalam(): boolean; /** Adegan, layar gelap, makan, atau kotak dialog. */ sibuk(): boolean; /** Ada misi cerita yang sedang berjalan. */ cerita(): boolean; nanti(fn: () => void): void;
}
/** Di teras rumah Mbah, di samping jalur keluarnya. */
const BERDIRI = [[0.98, 2.75], [-1.05, 2.9], [0.9, 3.2], [-0.8, 3.4]] as const, KETUKAN = [0.6, 0.88, 1.16], jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
type Tahap = 'ketuk' | /** Ia bilang mau pergi. */ 'pamit' | /** Farel sudah keluar. */ 'sambut' | 'bicara' | 'tanya';

export class KetukTamu {
  private k: { t: Teman; n: Npc; tahap: Tahap; u: number; bunyi: number; kata: number; lalu: (() => void) | null } | null = null; private diam = 0;
  constructor(private d: DuniaTamu) {}
  get mengetuk() { return this.k?.tahap === 'ketuk'; }
  punya(n: Npc) { return this.k?.n === n; }
  batal() { const k = this.k; if (!k) return; this.k = null; if (this.d.sapaan.punya(k.n)) this.d.sapaan.tutup(); JANJI.delete(k.t); }
  /** Hanya untuk menguji: teman tertentu datang sekarang. */
  datang(t: Teman) {
    const { s } = this.d, h = HOUSES[0], q = BERDIRI.map(([u, v]) => diTapak(h, u, v)), di: Tempat = hadap(q.find((p) => { const g = { ...p }; return !resolveCircle(g, 0.26); }) ?? q[0], diTapak(h, 0, 1.9));
    s.hariIni.push('tamu'); JANJI.set(t, { hari: s.day, dari: s.hour - 0.01, sampai: s.hour + 1.5, di }); this.k = { t, n: this.d.orang(t), tahap: 'ketuk', u: 0, bunyi: 0, kata: 0, lalu: null };
  }
  /** Temannya kembali ke kebiasaannya, berjalan kaki kalau terlihat. */
  private lepas() { const k = this.k; this.k = null; if (k) JANJI.delete(k.t); }

  update(dt: number) {
    const { d } = this, { s } = d, dalam = d.dalam(), k = this.k;
    if (!k) { this.diam = dalam && !d.sibuk() ? this.diam + dt : dalam ? this.diam : 0; if (this.diam < TUNGGU_TAMU || !hariTamu(s) || !jamTamu(s.hour) || d.cerita()) return; this.diam = 0; const t = pilihTamu(s, (q) => d.ajak.bisa(q)); if (t) this.datang(t); return; }
    if (!JANJI.has(k.t)) { this.k = null; return; } if (d.sibuk()) return; k.u += dt;
    if (k.tahap === 'ketuk') {
      if (!dalam) { k.tahap = 'sambut'; k.u = 0; d.hud.gumam(null); return; }
      const ke = k.u < KETUK_LAGI ? 0 : 1, u = k.u - ke * KETUK_LAGI; while (k.bunyi < (ke + 1) * 3 && u >= KETUKAN[k.bunyi - ke * 3]) { sfx.ketuk(); k.bunyi++; } if (!k.kata && k.u > 1.9) { k.kata = 1; d.hud.gumam('Dari luar', kataTamu(k.t, 'panggil'), 3.5); }
      if (k.u > PAMIT) { k.tahap = 'pamit'; k.u = 0; d.hud.gumam('Dari luar', kataTamu(k.t, 'pergi'), 3.5); } return;
    }
    if (k.tahap === 'pamit') { if (!dalam || k.u > SUDAH_JAUH) this.lepas(); return; } // keluar sekarang: ia terlihat sedang berjalan pergi
    if (dalam || jarak(d.player.pos, k.n) > 9) { if (d.sapaan.punya(k.n)) d.sapaan.tutup(); return this.lepas(); }
    if (k.tahap === 'sambut') { if (k.u > 0.5) this.bicara([{ siapa: k.t, teks: kataTamu(k.t, 'buka'), klip: 'lambai', mood: 'senang' }], () => this.tawari()); return; }
    if (k.tahap === 'bicara' && !d.sapaan.punya(k.n)) { const { lalu } = k; k.tahap = 'tanya'; k.lalu = null; k.u = 0; if (lalu) lalu(); else this.lepas(); return; }
    if (k.tahap === 'tanya' && k.u > 4) this.lepas();
  }
  private bicara(kata: Giliran[], lalu: (() => void) | null) { const k = this.k; if (!k) return; k.tahap = 'bicara'; k.lalu = lalu; this.d.sapaan.mulai({ [k.t]: k.n }, kata, false); }
  private tawari() {
    const { d } = this, k = this.k; if (!k) return; const { t } = k, pilih = (fn: () => void) => () => d.nanti(() => { if (this.k) this.k.u = 0; fn(); });
    const acara = ACARA[t].filter((a) => a !== 'masak' && d.ajak.boleh(a)); // masak-masakannya di halaman rumahnya sendiri
    d.nanti(() => d.hud.ask('', `${t} nunggu jawabanmu.`, [...acara.map((a) => ({ text: TULISAN[a], run: pilih(() => this.setuju(t, a)) })), { text: 'Nanti aja, ya', run: pilih(() => this.bicara([{ siapa: 'Farel', klip: 'geleng', mood: 'biasa' }, { siapa: t, teks: kataTolakTamu(t), klip: 'angkatBahu', mood: 'biasa' }], null)) }]));
  }
  private setuju(t: Teman, a: Acara) { this.bicara([{ siapa: 'Farel', teks: kataAjak(a), klip: 'tunjukBelakang', mood: 'senang' }, { siapa: t, teks: kataMau(t, a), klip: 'angguk', mood: 'senang' }], () => { this.k = null; this.d.ajak.mulai(t, a, 0); }); }
}
