import * as THREE from 'three';
import type { Player } from '../actors/player';
import { sfx } from '../core/audio';
import { Pemeran } from './pemeran';

// Tanda di badan Farel: terengah saat tenaganya habis, dan mengusap keringat saat kepanasan. Tidak ada tulisan peringatan.
const USAP = 1.7, TIAP_USAP = 16, PUDAR = 0.6;

export class Letih {
  private m: Pemeran; private apa: 'terengah' | 'usap' | null = null; private t = 0; private surut = 0; private sejakUsap = 6; private sejakNapas = 9;
  constructor(private p: Player) { this.m = new Pemeran('Farel', p.char, null); }
  /** Badannya sedang dipakai di sini. */ get aktif() { return !!this.apa || this.surut > 0; }
  /** Tepat saat tenaganya habis. */
  habis() { sfx.terengah(); this.sejakNapas = 0; }
  private henti() { if (this.apa) { this.apa = null; this.surut = PUDAR; this.m.main(null); this.m.raihKe = 0; this.p.char.usaiEkspresi(); } }
  /** Dipanggil sesudah badannya digerakkan. `bebas` = badannya tidak sedang dipakai obrolan, adegan, atau makan. */
  akhir(dt: number, bebas: boolean, lelah: boolean, panas: boolean) {
    const { m, p } = this, diam = p.speed < 0.4; this.sejakUsap += dt; this.sejakNapas += dt;
    if (!bebas) { this.henti(); this.surut = 0; return; }
    if (lelah && this.sejakNapas > 2.4) { this.sejakNapas = 0; sfx.terengah(); }
    if (lelah && diam && this.apa !== 'terengah') { this.apa = 'terengah'; m.main('terengah'); m.mood = 'biasa'; m.raihKe = 0; }
    else if (this.apa === 'terengah' && (!lelah || !diam)) this.henti();
    if (!this.apa && !lelah && panas && this.sejakUsap > TIAP_USAP) {
      this.apa = 'usap'; this.t = this.sejakUsap = 0; m.raihKe = 1;
      m.tuju = (v) => { const u = Math.min(1, this.t / USAP), r = p.char.root; p.char.kepala(v); return v.add(new THREE.Vector3(-0.09 + 0.17 * Math.min(1, Math.max(0, (u - 0.35) / 0.4)), 0.075, 0.12).multiplyScalar(r.scale.x).applyAxisAngle(THREE.Object3D.DEFAULT_UP, r.rotation.y)); };
    }
    if (this.apa === 'usap') { this.t += dt; if (this.t > USAP * 0.8) m.raihKe = 0; if (this.t > USAP) this.henti(); }
    if (!this.apa && (this.surut -= dt) <= 0) return;
    m.update(dt, -1, (_, v) => v, !!this.apa, p.pos, !diam);
  }
}
