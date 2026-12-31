import * as THREE from 'three';
import { terrainHeight, type P2 } from '../world/layout';
import { kotak, rakit, silinder } from './kegiatan/benda';
import { BATANG_AWAL, umurBatang, type Umur } from './layangAturan';
import type { GameState } from './state';

/** Batang yang boleh dipilih di pinggir jalan setapak, dan tempat aman untuk menunggu selama ditebang. */
export const BATANG: (P2 & { aman: P2 })[] = [[49.95, -51.8, 46.5, -48.7], [48.9, -53.9, 46.2, -50.1], [50.3, -55.65, 45.9, -54.1], [50.3, -57.75, 46, -55.9], [48.9, -59.5, 46, -55.8], [52.05, -60.9, 46.9, -60.9]].map(([x, z, u, v]) => ({ x, z, aman: { x: u, z: v } }));
const WARNA: Record<Umur, [batang: number, ruas: number, daun: number]> = { m: [0xa6cc5e, 0xe4d9a4, 0x9fce5a], p: [0x5f8a37, 0xb9c981, 0x5d9440], t: [0xc2ab58, 0x8d7a3c, 0xa59a4c] }, TINGGI: Record<Umur, number> = { m: 5, p: 6.5, t: 7.5 }, RUAS = 0.5;
/** Satu batang berdiri, pangkalnya di titik nol. Yang muda masih berpelepah, yang tua berjamur putih. */
export function bentukBatang(u: Umur) {
  const [w, r, d] = WARNA[u], b: [THREE.BufferGeometry, number][] = [], n = TINGGI[u] / RUAS, jari = (i: number) => (u === 't' ? 0.066 : 0.056) * (1 - (i / n) * 0.62);
  for (let i = 0; i < n; i++) {
    b.push([new THREE.CylinderGeometry(jari(i + 1), jari(i), RUAS, 7, 1, true).translate(0, (i + 0.5) * RUAS, 0), w], [new THREE.CylinderGeometry(jari(i) * 1.16, jari(i) * 1.16, 0.022, 7, 1, true).translate(0, i * RUAS + 0.02, 0), r]);
    if (u === 'm' && i > 0 && i < 6) b.push([new THREE.CylinderGeometry(jari(i) * 1.3, jari(i) * 1.2, 0.26, 6, 1, true, i * 2, 3.6).translate(0, i * RUAS + 0.14, 0), 0xc99f62]);
    if (u === 't' && i < 7) b.push([kotak(0.05, 0.09, 0.012, 0, 0, jari(i)).rotateY(i * 2.1).translate(0, i * RUAS + 0.24, 0), 0xf0eddc]);
    if (i > n * 0.45) for (let k = 0; k < 2; k++) b.push([new THREE.ConeGeometry(0.07, 0.62, 3).scale(1, 1, 0.25).rotateZ(-2.1).translate(0.3, 0, 0).rotateY(i * 2.4 + k * 3).translate(0, i * RUAS + 0.1, 0), d]);
  }
  return rakit(b);
}
/** Potongan bambu sedepa yang dibawa pulang. */
export const potongan = (u: Umur) => rakit([0, 1, 2].flatMap((i): [THREE.BufferGeometry, number][] => [[silinder(0.03, 0.03, 0.36, 0, (i - 1) * 0.37, 0, 9), WARNA[u][0]], [silinder(0.033, 0.033, 0.02, 0, (i - 1) * 0.37 + 0.18, 0, 9), WARNA[u][1]]]));
export class KebunBambu {
  private batang = BATANG.map(() => null as THREE.Mesh | null); private umur = BATANG.map(() => null as Umur | null);
  constructor(private scene: THREE.Scene) {}
  /** Dibangun saat Farel mendekat, dan hanya diganti kalau umurnya berubah. `disembunyikan` = sedang ditebang. */
  update(s: GameState, p: P2, disembunyikan = -1) {
    const dekat = Math.hypot(p.x - 49, p.z + 56) < 48; for (let i = 0; i < BATANG_AWAL.length; i++) {
      const u = dekat ? umurBatang(s, i) : null; if (u !== this.umur[i]) { const m = this.batang[i]; m?.removeFromParent(); m?.geometry.dispose(); this.umur[i] = u; this.batang[i] = null; if (u) { const q = (this.batang[i] = bentukBatang(u)), { x, z } = BATANG[i]; q.position.set(x, terrainHeight(x, z), z); q.rotation.y = i * 1.7; this.scene.add(q); } }
      const q = this.batang[i]; if (q) q.visible = i !== disembunyikan;
    }
  }
}
