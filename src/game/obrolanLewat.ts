import { Seruan, suaraDialog } from '../core/audio';
import type { Hud } from '../ui/hud';
import { walkHeight, type P2 } from '../world/layout';
import type { Npc } from './game';
import { sebutan } from './kenalan';
import { DENGAR, kataObrolan, pilihObrolanWarga, sudahDengar } from './obrolanAturan';
import { bacaan } from './pemeran';
import type { GameState } from './state';
import type { Tetangga } from './tetangga';

// Dua warga yang sedang mengobrol di jalan terdengar saat Farel lewat: suaranya dari tempat mereka, mulutnya bergerak, dan yang lain mendengarkan.
export interface DuniaLewat { s: GameState; hud: Hud; farel: P2; tetangga: Tetangga }
type Orang = { n: Npc; kunci: string };
/** Jeda antara ucapan dan jawabannya, dan paling lama satu ucapan (detik). */
const JEDA = 0.35, PALING_LAMA = 8, jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

export class ObrolanLewat {
  private suara = new Seruan({ ref: 3.5, turun: 1.1 }); private k: { i: number; o: [Orang, Orang]; g: 0 | 1; t: number; bicara: boolean; rekaman: boolean; lama: number } | null = null; private jeda = 4; private T = 0;
  constructor(private d: DuniaLewat) { d.tetangga.dengar = { keras: (n) => this.keras(n), giliran: (n) => { const { k } = this; return !k || !k.o.some((q) => q.n === n) ? null : k.bicara && k.o[k.g].n === n; } }; }
  /** Kerasnya suara orang ini, atau -1 kalau ia sedang diam. */
  private keras(n: Npc) { const { k } = this; return k?.bicara && k.o[k.g].n === n ? Math.max(0, Math.min(1, 0.45 + 0.75 * Math.sin(this.T * 17) * Math.sin(this.T * 5.3))) : -1; }
  henti() { if (!this.k) return; this.k = null; this.suara.henti(); this.jeda = DENGAR.jeda; }
  private ucap() {
    const { d } = this, k = this.k!, { n, kunci } = k.o[k.g], teks = kataObrolan(k.i, k.g); k.t = 0; k.bicara = true; k.lama = bacaan(teks); this.suara.ucap(teks, { x: n.x, y: walkHeight(n.x, n.z) + 1.2, z: n.z }); k.rekaman = this.suara.jalan;
    if (jarak(n, d.farel) < DENGAR.tulisan) d.hud.gumam(sebutan(d.s, kunci), teks, k.lama + 0.6, true); d.tetangga.tahanObrol(k.o[0].n, k.o[1].n, k.lama + 3);
  }
  /** `bebas` = tidak ada dialog, kegiatan, atau adegan. */
  update(dt: number, bebas: boolean) {
    const { d, k } = this; this.T += dt; if (!bebas || suaraDialog.sisa() !== null) { if (k) this.henti(); return; } // orang yang bicara ke Farel didahulukan
    if (!k) { if ((this.jeda -= dt) > 0 || d.hud.bergumam) return; this.jeda = 0.5; const q = d.tetangga.pasangan(d.farel, DENGAR.mulai), i = q && pilihObrolanWarga(d.s, q[0].kunci, q[1].kunci); if (!q || !i) return; this.k = { i: i.i, o: i.balik ? [q[1], q[0]] : q, g: 0, t: 0, bicara: false, rekaman: false, lama: 0 }; this.ucap(); return; }
    const { n } = k.o[k.g], l = jarak(n, d.farel); if (l > DENGAR.henti || !d.tetangga.mengobrol(k.o[0].n, k.o[1].n)) return this.henti(); k.t += dt;
    if (k.bicara) { this.suara.atur(1, { x: n.x, y: walkHeight(n.x, n.z) + 1.2, z: n.z }); if (k.rekaman ? !this.suara.jalan || k.t > PALING_LAMA : k.t > k.lama) { k.bicara = false; k.t = 0; } return; }
    if (k.t < JEDA) return; if (k.g === 1) return this.henti(); k.g = 1; sudahDengar(d.s, k.i); this.ucap(); // yang terpotong di tengah boleh terdengar lagi nanti
  }
}
