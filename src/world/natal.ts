import * as THREE from 'three';
import { cahaya } from '../core/materials';
import { kotak, rakit, silinder } from '../game/kegiatan/benda';
import { HOUSES } from './layout';

/** Rumah keluarga Yohanes, dan letak hiasannya di teras (u, tinggi, v). */
export const RUMAH_NATAL = HOUSES[36];
const TIANG = [-3.28, -1.1, 1.1, 3.28], KAWAT = { y: 2.46, v: 3.14, lendut: 0.17 }, WARNA = [0xff5a45, 0xffd35a, 0x58d07a, 0x5aa8ff], BINTANG = [[2.15, 2.02, 2.95], [-2.2, 2.12, 2.95]], JARI = [0.25, 0.17];
const bintang = (r: number) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, l = i % 2 ? r * 0.42 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * l, Math.sin(a) * l); } return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.001, bevelOffset: -r * 0.12, bevelSegments: 1 }).translate(0, 0, -0.015); };

/** Lampu kecil dan bintang kertas di teras Warga 36. Hanya bekerja kalau `ada` berubah, dan hiasannya baru dibuat saat pertama kali dibutuhkan. Tanpa lampu sungguhan. */
export class Natal {
  private ada = false; private g: THREE.Group | null = null;
  constructor(readonly scene: THREE.Scene) {}
  atur(ada: boolean) { if (ada === this.ada) return; this.ada = ada; if (ada) this.g ??= this.buat(); if (this.g) this.g.visible = ada; }
  private buat() {
    const g = new THREE.Group(), redup: [THREE.BufferGeometry, number][] = [], nyala: [THREE.BufferGeometry, number][] = []; let k = 0;
    // kawatnya melengkung di antara tiang, lampunya menggantung sedikit di bawahnya
    for (let i = 1; i < TIANG.length; i++) {
      const [a, b] = [TIANG[i - 1], TIANG[i]], di = (t: number) => new THREE.Vector3(a + (b - a) * t, KAWAT.y - KAWAT.lendut * 4 * t * (1 - t), KAWAT.v); redup.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(di)), 10, 0.007, 4), 0x2f4a38]);
      for (let j = 0; j < 7; j++) { const q = di((j + 0.5) / 7); redup.push([silinder(0.011, 0.011, 0.03, q.x, q.y - 0.015, q.z, 6), 0x2f4a38]); nyala.push([new THREE.SphereGeometry(0.026, 7, 5).scale(1, 1.4, 1).translate(q.x, q.y - 0.055, q.z), WARNA[k++ % WARNA.length]]); }
    }
    BINTANG.forEach(([u, y, v], i) => { nyala.push([bintang(JARI[i]).translate(u, y, v), i ? 0xffe9b0 : 0xff6a4a]); redup.push([kotak(0.006, 2.6 - y - JARI[i] * 0.85, 0.006, u, (2.6 + y + JARI[i] * 0.85) / 2, v), 0xd8c49a]); });
    const lampu = new THREE.Mesh(rakit(nyala).geometry, cahaya.lampu); g.add(rakit(redup), lampu); g.position.set(RUMAH_NATAL.x, 0, RUMAH_NATAL.z); g.rotation.y = RUMAH_NATAL.rot; g.updateMatrixWorld(true); g.traverse((q) => { q.matrixAutoUpdate = false; }); this.scene.add(g); return g;
  }
}
