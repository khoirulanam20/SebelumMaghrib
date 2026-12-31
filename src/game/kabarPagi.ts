import * as THREE from 'three';
import { soft } from '../core/materials';
import { BUDI, diTapak, type P2 } from '../world/layout';
import { LAYER_BAYANGAN_RUANG, LAYER_RUANG } from '../world/ruang';

// Kabar pagi: siapa yang memberi tahu Farel ke mana ia harus pergi. Aturannya di misi.ts (`kabarPagi`), pemakaiannya di game.ts (`kabarkan`).
/** Lama menunggu kabar (detik) sebelum tugas dan penandanya tampil sendiri, jarak (m) terdengar atau terbaca, dan jam Mbah sudah terlalu jauh untuk pamit. */
export const TUNGGU_KABAR = 10, DENGAR = 6, BACA = 1.8, PAMIT = 7;
/** Letak catatan di meja makan rumah Mbah, dan permukaan mejanya. */
export const MEJA_CATATAN: P2 = diTapak(BUDI, 2.2, -2.42);
const TINGGI = 1.03;
/** Kertas catatan Mbah di meja makan. */
export class Catatan {
  private m: THREE.Mesh | null = null;
  constructor(private scene: THREE.Scene) {}
  atur(ada: boolean) {
    if (!ada) { if (this.m) this.m.visible = false; return; }
    if (!this.m) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 96; const k = c.getContext('2d')!; k.fillStyle = '#fbf6e6'; k.fillRect(0, 0, 128, 96); k.strokeStyle = '#35508a'; k.lineWidth = 3;
      for (let i = 0; i < 4; i++) { k.beginPath(); for (let x = 14; x < 112 - (i === 3 ? 50 : (i % 2) * 14); x += 4) k.lineTo(x, 22 + i * 18 + Math.sin(x * 0.9 + i) * 4); k.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = (this.m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12).rotateX(-Math.PI / 2), soft({ map: t })));
      m.position.set(MEJA_CATATAN.x, TINGGI, MEJA_CATATAN.z); m.rotation.y = BUDI.rot + Math.PI + 0.15; m.receiveShadow = true; m.layers.set(LAYER_RUANG); m.layers.enable(LAYER_BAYANGAN_RUANG); this.scene.add(m);
    }
    this.m.visible = true;
  }
}
