import * as THREE from 'three';
import type { Player } from '../actors/player';
import { walkHeight, type P2 } from '../world/layout';
import { BENDA_KEPING, tasDafa } from './bendaKeping';
import type { Npc } from './game';
import { BUKU_JATUH, beriGaco, jawabEmas, perluGaco, perluTanyaEmas } from './kepingAturan';
import { gacoBesiDafa, tanyaEmas } from './lakonKeping';
import type { GameState } from './state';
import type { Lakon } from './sutradara';

// Yang tinggal di dunia dari misi keping gambar: bukunya yang tergeletak di lapangan, tas Dafa yang terbuka, dan dua pertemuan sesudahnya.
export interface TuanKeping {
  scene: THREE.Scene; s: GameState; player: Player; orang(n: string): Npc | undefined; leluasa(t: 'Dafa'): boolean; terlihat(q: P2): boolean;
  lakon(l: Lakon, usai: (jawab?: string) => void, opsi?: [string, string][]): void; periksa(): void; toast(t: string, d?: number): void;
}
/** Jarak Dafa menghampiri Farel (m). */
const MENDEKAT = 5.2;
export class KepingDunia {
  private buku: THREE.Mesh | null = null; private diambil = false; private tas: THREE.Group | null = null; private jeda = 2;
  constructor(private d: TuanKeping) {}
  /** Farel mengangkat bukunya. */
  ambil() { this.diambil = true; this.atur(); }
  /** Yang emas dicabut dari halamannya: bekasnya kosong. */
  ambilEmas() { const b = this.buku; if (!b) return; const q = BENDA_KEPING.bukuKepingKosong(); q.position.copy(b.position); q.quaternion.copy(b.quaternion); b.removeFromParent(); b.geometry.dispose(); this.buku = q; this.d.scene.add(q); }
  private atur() {
    const { scene, s } = this.d, langkah = s.misi.kepingHilang, ada = !!langkah && ['keAyam', 'ayam', 'keLapangan'].includes(langkah) && !this.diambil; if (!ada && !this.buku) { if (langkah !== 'keLapangan') this.diambil = false; return; }
    if (!ada) { this.buku!.removeFromParent(); this.buku!.geometry.dispose(); this.buku = null; return; }
    if (!this.buku) { const q = BUKU_JATUH; this.buku = BENDA_KEPING.bukuKepingBuka(); this.buku.position.set(q.x, walkHeight(q.x, q.z) + 0.03, q.z); this.buku.rotation.set(-Math.PI / 2, 0, q.yaw, 'YXZ'); scene.add(this.buku); }
  }
  /** Tasnya menempel di tulang dada Dafa selama misinya, dan dilepas sesudah ia tidak terlihat. */
  private aturTas() {
    const { s } = this.d, o = this.d.orang('Dafa'); if (!o) return; const perlu = 'kepingHilang' in s.misi && s.misi.kepingHilang !== 'panik' || (s.misi.kepingHilang === 'panik' && (!!this.tas || !this.d.terlihat(o) || o.c.root.visible === false));
    if (perlu && !this.tas) { const dada = o.c.root.getObjectByName('dada'); if (!dada) return; this.tas = tasDafa(); const u = o.c.root.scale.x; this.tas.scale.setScalar(u * 0.92); o.c.root.updateWorldMatrix(true, true); const y = o.c.root.rotation.y; dada.getWorldPosition(this.tas.position); this.tas.position.add(new THREE.Vector3(0, 0.155, -0.165).multiplyScalar(u).applyAxisAngle(new THREE.Vector3(0, 1, 0), y)); this.tas.rotation.y = y + Math.PI; this.d.scene.add(this.tas); this.tas.updateWorldMatrix(true, true); dada.attach(this.tas); }
    else if (!('kepingHilang' in s.misi) && this.tas && !this.d.terlihat(o)) { this.tas.removeFromParent(); this.tas = null; }
  }
  /** `bebas` = tidak ada adegan, kegiatan, atau orang yang sedang diikuti. */
  update(dt: number, bebas: boolean) {
    this.atur(); this.aturTas(); const { s, player: p } = this.d; if (!bebas || p.riding || !p.grounded) { this.jeda = Math.max(this.jeda, 1); return; } if ((this.jeda -= dt) > 0) return; this.jeda = 0.3;
    const tanya = perluTanyaEmas(s), gaco = !tanya && perluGaco(s); if ((!tanya && !gaco) || s.hour >= 17) return; const o = this.d.orang('Dafa'); if (!o || o.pergi || o.tempel || o.duduk || !this.d.leluasa('Dafa') || Math.hypot(o.x - p.pos.x, o.z - p.pos.z) > MENDEKAT) return;
    const f = { x: p.pos.x, z: p.pos.z }, q = { x: o.x, z: o.z };
    if (tanya) this.d.lakon(tanyaEmas(f, q), (j) => { jawabEmas(s, j === 'mengaku' ? 'mengaku' : 'diam'); this.d.periksa(); }, [['mengaku', 'Mengaku'], ['diam', 'Diam saja']]);
    else this.d.lakon(gacoBesiDafa(f, q), () => { beriGaco(s); this.d.toast('Gaco besi: tepukanmu lebih gampang membalik keping', 4); this.d.periksa(); });
  }
}
