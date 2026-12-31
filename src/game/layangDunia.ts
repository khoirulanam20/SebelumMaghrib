import type * as THREE from 'three';
import type { Hud } from '../ui/hud';
import type { LayarDunia } from '../ui/layarChiki';
import { LayarRakit } from '../ui/layarRakit';
import type { Player } from '../actors/player';
import { BUDI, diTapak, type P2 } from '../world/layout';
import type { Npc } from './game';
import { BATANG, KebunBambu } from './kebunBambu';
import type { Buat } from './kegiatan/jenis';
import { tebangBambu } from './kegiatan/tebang';
import { CIRI, halanganTebang, kurangBahan, umurBatang } from './layangAturan';
import type { Peristiwa } from './senang';
import type { GameState } from './state';

// Layang-layang di dunia: kebun bambu, teras tempat merakit, dan lapangan.

export interface TitikMain { readonly x: number; readonly z: number; r: number; label: () => string | null; use: () => void }
export interface TuanLayang {
  s: GameState; hud: Hud; scene: THREE.Scene; player: Player; orang(n: string): Npc | undefined; leluasa(t: 'Rizky' | 'Nabila' | 'Dafa'): boolean; /** Tokohnya mau diajak bicara untuk misi, atau harus pindah tempat. */ dicari(t: 'Rizky'): boolean;
  /** Tidak ada misi yang memakai tempat ini. */ sepi(p: P2, r: number): boolean; titik(q: TitikMain): void;
  layar(buat: () => LayarDunia): void; main(k: Buat, usai: (hasil?: string) => void): void; nanti(fn: () => void): void; senangkan(p: Peristiwa): void; periksa(): void;
}
/** Di depan bangku teras Mbah. */
const MEJA = diTapak(BUDI, -0.7, 2.3);
export class LayangDunia {
  private kebun: KebunBambu; private ditebang = -1; /** Rizky yang sedang ikut ke kebun bambu. */ private guru: Npc | null = null;
  constructor(private d: TuanLayang) {
    this.kebun = new KebunBambu(d.scene); const { s } = d;
    BATANG.forEach((q, i) => d.titik({ x: q.x, z: q.z, r: 1.7, label: () => (umurBatang(s, i) && !d.player.riding && d.sepi(q, 14) ? 'Lihat bambunya' : null), use: () => this.lihat(i) }));
    d.titik({ ...MEJA, r: 1.15, label: () => (s.bambu && !d.player.riding && d.sepi(MEJA, 4) ? 'Buat layangan' : null), use: () => this.rakit() });
  }
  update() {
    const { s, player: p } = this.d; this.kebun.update(s, p.pos, this.ditebang); const g = this.guru;
    if (g && this.ditebang < 0 && (this.d.dicari('Rizky') || Math.hypot(g.x - p.pos.x, g.z - p.pos.z) > 16)) this.lepasGuru();
  }
  private lepasGuru() { const g = this.guru; if (!g) return; this.guru = null; g.c.usaiEkspresi(); Object.assign(g, { dipegang: false, patuh: false, ke: undefined }); }
  // ---------- bambu ----------
  private lihat(i: number) {
    const { s, hud } = this.d, u = umurBatang(s, i); if (!u) return; const h = halanganTebang(s); if (h) return hud.toast(h, 3);
    if (!s.layangTahu && this.d.leluasa('Rizky')) return this.ajari(i);
    hud.ask('', CIRI[u], [{ text: 'Panggil Pak Supri, tebang yang ini', run: () => this.d.nanti(() => this.tebang(i)) }, { text: 'Cari yang lain', run: () => {} }]);
  }
  /** Pertama kali: Rizky menyusul dan mengajari memilih. */
  private ajari(i: number) {
    const { s, hud } = this.d; hud.fade('Rizky menyusul ke kebun bambu', () => {
      const n = this.d.orang('Rizky')!, { aman } = BATANG[i], p = this.d.player.pos, l = Math.hypot(aman.x - p.x, aman.z - p.z) || 1, x = p.x + ((aman.x - p.x) / l) * 1.3, z = p.z + ((aman.z - p.z) / l) * 1.3; Object.assign(n, { x, z, yaw: Math.atan2(p.x - x, p.z - z), pergi: false, duduk: undefined, tempel: undefined, ke: undefined, path: undefined, dipegang: true, patuh: true }); n.c.root.rotation.y = n.yaw; this.guru = n; s.layangTahu = true;
      this.d.nanti(() => hud.say([['Rizky', 'Bapakku yang nebang. Kita tinggal pilih batangnya.'], ['Rizky', 'Yang masih ada pelepahnya jangan. Masih muda, gampang patah.'], ['Rizky', 'Yang kuning kusam juga jangan. Kuat sih, tapi berat.'], ['Rizky', 'Cari yang hijau tua dan bersih. Itu yang pas.']], () => this.d.nanti(() => this.lihat(i))));
    }, 0.7);
  }
  private tebang(i: number) {
    const { s, hud } = this.d; if (halanganTebang(s) || !umurBatang(s, i) || !this.d.sepi(BATANG[i], 14)) return; const guru = this.guru;
    hud.fade('Pak Supri datang bawa arit', () => { this.ditebang = i; this.d.main(tebangBambu(i, guru, (ya) => (this.ditebang = ya ? i : -1)), () => { this.lepasGuru(); this.d.periksa(); hud.toast('Bambunya diikat di tas. Raut di teras Mbah.', 4); }); }, 0.7);
  }
  // ---------- merakit ----------
  private rakit() { const { s, hud } = this.d, k = kurangBahan(s); if (k) return hud.toast(k, 3.5); this.d.layar(() => new LayarRakit(s, (l) => { if (!l) return; this.d.senangkan('mainBareng'); this.d.periksa(); hud.toast('Layangannya masuk tas. Main di lapangan kalau ada angin.', 4); })); }
}
