import type * as THREE from 'three';
import { walkHeight } from '../world/layout';
import { kotak, rakit, silinder } from './kegiatan/benda';
import type { GameState } from './state';
import { LETAK, TIANG_LAMPU, gantiLampu } from './tokoh';

// Tangga bambu di tiang lampu jalan, selama Pak RT mengganti lampunya di hari 3.
const L = LETAK.lampuJalan, TINGGI = 4.7, KAKI = 0.5, LEBAR = 0.17;
export class TanggaLampu {
  private m: THREE.Mesh | null = null;
  constructor(private scene: THREE.Scene, private terlihat: (q: { x: number; z: number }) => boolean) {}
  /** Datang dan diambilnya hanya saat tiangnya tidak terlihat. */
  atur(s: GameState) {
    const ada = gantiLampu(s); if (ada === !!this.m || this.terlihat(TIANG_LAMPU)) return;
    if (!ada) { this.m!.removeFromParent(); this.m!.geometry.dispose(); this.m = null; return; }
    const jarak = Math.hypot(TIANG_LAMPU.x - L.x, TIANG_LAMPU.z - L.z) - KAKI - 0.12, m = (this.m = rakit([...[-1, 1].map((k): [THREE.BufferGeometry, number] => [silinder(0.028, 0.034, TINGGI, k * LEBAR, TINGGI / 2), 0xc9a84e]), ...Array.from({ length: 13 }, (_, i): [THREE.BufferGeometry, number] => [kotak(LEBAR * 2 + 0.08, 0.026, 0.026, 0, 0.3 + i * 0.34), 0xa98a3c])]));
    const x = L.x + Math.sin(L.yaw) * KAKI, z = L.z + Math.cos(L.yaw) * KAKI; m.rotation.order = 'YXZ'; m.position.set(x, walkHeight(x, z), z); m.rotation.set(Math.asin(jarak / TINGGI), L.yaw, 0); m.castShadow = true; this.scene.add(m);
  }
}
