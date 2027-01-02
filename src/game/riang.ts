import * as THREE from 'three';
import type { Player } from '../actors/player';
import { sfx } from '../core/audio';
import { walkHeight } from '../world/layout';
import { duniaLepas, type DuniaLepas, type Lepas } from './fisika';
import { Pemeran } from './pemeran';
import type { Suasana } from './senang';

// Rasa senang yang terlihat dari cara jalannya: melompat kecil sambil bersiul, atau menunduk sambil menendang kerikil.
const TIAP_LOMPAT = 6.5, TIAP_SEPAK = 7.5, PUDAR = 0.6;
/** Kaki menyentuh kerikilnya sekian detik sesudah gerakannya mulai, dan kerikilnya hilang sesudah selama ini. */
const KENA = 0.28, HILANG = 1.8, BATU = 0.028;

export class Riang {
  private m: Pemeran; private kini: Suasana = null; private surut = 0; private sejak = 0; private kali = 0;
  private batu: THREE.Mesh | null = null; private laju = new THREE.Vector3(); private umur = HILANG; private tunda = 0; private dunia: DuniaLepas | null = null; private lepasan: Lepas | null = null;
  constructor(private scene: THREE.Scene, private p: Player) { this.m = new Pemeran('Farel', p.char, null); }
  /** Badannya sedang dipakai di sini. */ get aktif() { return !!this.kini || this.surut > 0; }
  private henti() { if (!this.kini) return; this.kini = null; this.surut = PUDAR; this.tunda = 0; this.m.main(null); this.p.char.usaiEkspresi(); }
  /** Dipanggil sesudah badannya digerakkan. `bebas` = badannya tidak sedang dipakai yang lain. */
  akhir(dt: number, bebas: boolean, rasa: Suasana) {
    const { m, p } = this, jalan = p.speed > 0.6, santai = jalan && !p.berlari && p.grounded; this.gelinding(dt);
    if (!bebas) { this.henti(); this.surut = 0; return; }
    const mau = rasa === 'habis' || (rasa === 'penuh' && santai) ? rasa : null;
    if (mau !== this.kini) { this.henti(); if (mau) { this.kini = mau; this.sejak = 3; m.mood = mau === 'penuh' ? 'senang' : 'sedih'; } }
    this.sejak += dt;
    if (this.kini === 'penuh' && this.sejak > TIAP_LOMPAT) { this.sejak = 0; m.main('jingkrak'); if (this.kali++ % 2 === 0) sfx.siulan(); }
    if (this.kini === 'habis') { if (santai && this.sejak > TIAP_SEPAK) { this.sejak = 0; this.tunda = KENA; m.main('sepakKerikil'); } else if (!m.klip) m.main('murung'); }
    if (this.tunda > 0 && (this.tunda -= dt) <= 0) this.sepak();
    if (!this.kini && (this.surut -= dt) <= 0) return;
    m.update(dt, -1, (_, v) => v, !!this.kini, p.pos, jalan);
  }
  private sepak() {
    if (!this.batu) { this.batu = new THREE.Mesh(new THREE.IcosahedronGeometry(BATU), new THREE.MeshStandardMaterial({ color: 0x8d8478, roughness: 1 })); this.scene.add(this.batu); }
    const { pos, yaw, speed } = this.p, a = yaw + (Math.random() - 0.5) * 0.5, v = speed + 2.6; this.umur = 0; this.batu.visible = true;
    this.batu.position.set(pos.x + Math.sin(yaw) * 0.34, pos.y + BATU, pos.z + Math.cos(yaw) * 0.34); this.laju.set(Math.sin(a) * v, 1.1, Math.cos(a) * v); sfx.kelereng(0); this.batu.scale.setScalar(1);
    // kerikil tidak cukup penting untuk mengunduh mesinnya; kalau kebetulan sudah ada, dipakai
    this.dunia?.buang(); this.dunia = duniaLepas(undefined, 0.1); this.lepasan = this.dunia?.tambah({ bentuk: { titik: new Float32Array(this.batu.geometry.attributes.position.array) }, di: this.batu.position, putar: this.batu.quaternion, laju: this.laju, pusing: new THREE.Vector3(this.laju.z, 0, -this.laju.x).multiplyScalar(9), lenting: 0.35, gesek: 0.7, hambat: [0.5, 1.5] }) ?? null;
  }
  private gelinding(dt: number) {
    const b = this.batu, v = this.laju; if (!b || this.umur >= HILANG) return; this.umur += dt; b.scale.setScalar(Math.min(1, Math.max(0.01, (HILANG - this.umur) / 0.3))); if (this.umur >= HILANG) { b.visible = false; this.dunia?.buang(); this.dunia = this.lepasan = null; return; } // mengecil, bukan hilang mendadak
    const q = this.lepasan; if (q?.hidup) { this.dunia!.langkah(dt); q.pasang(b); if (q.hidup) { const l = q.laju; v.set(l.x, l.y, l.z); } return; }
    v.y -= 12 * dt; b.position.addScaledVector(v, dt); b.rotation.x += v.z * dt * 9; b.rotation.z -= v.x * dt * 9;
    const y = walkHeight(b.position.x, b.position.z) + BATU; if (b.position.y < y) { b.position.y = y; v.y = v.y < -0.8 ? -v.y * 0.35 : 0; v.x *= 1 - Math.min(1, dt * 3.5); v.z *= 1 - Math.min(1, dt * 3.5); }
  }
}
