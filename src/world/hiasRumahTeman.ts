import * as THREE from 'three';
import { rakit, silinder } from '../game/kegiatan/benda';
import { joranHalus } from './bendaHalus';
import { colliders } from './collision';
import { HOUSES, diTapak, walkHeight, type P2 } from './layout';

// Petunjuk tanpa tulisan: joran di teras Rizky, dan pot berjajar serta tungku mainan di halaman Nabila.
const taruh = (m: THREE.Object3D, q: P2, naik = 0) => { m.position.set(q.x, walkHeight(q.x, q.z) + naik, q.z); return m; };
/** Tungku mainan Nabila, tempatnya berdiri, dan tempat Farel di seberangnya. */
export const TUNGKU = { di: diTapak(HOUSES[13], -1.5, 4.85), nabila: diTapak(HOUSES[13], -2.25, 4.95), farel: diTapak(HOUSES[13], -0.8, 4.75) };
const pot = (tinggi: number, daun: number, bunga?: number) => rakit([[silinder(0.085, 0.13, 0.2, 0, 0.1, 0, 12), 0xb8623c], [silinder(0.14, 0.14, 0.03, 0, 0.2, 0, 12), 0xa35432], [silinder(0.115, 0.115, 0.012, 0, 0.212, 0, 12), 0x4a3526],
  ...Array.from({ length: 6 }, (_, i): [THREE.BufferGeometry, number] => [new THREE.SphereGeometry(0.07, 7, 5).scale(0.5, 1.5, 0.35).rotateZ(-0.55).rotateY((i * Math.PI) / 3).translate(Math.cos((i * Math.PI) / 3) * 0.06, 0.24 + tinggi, -Math.sin((i * Math.PI) / 3) * 0.06), daun]), ...(bunga ? [[new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.34 + tinggi, 0), bunga] as [THREE.BufferGeometry, number]] : [])]);
export function hiasRumahTeman(scene: THREE.Scene) {
  const g = new THREE.Group(), R = HOUSES[30], N = HOUSES[13];
  const joran = joranHalus(0x3f7f5a), s = diTapak(R, 2.72, 1.7); taruh(joran, s); joran.rotation.set(-0.19, R.rot, 0.05, 'YXZ'); // disandarkan ke dinding di samping jendela
  g.add(joran);
  for (let i = 0; i < 5; i++) { const q = diTapak(N, -2.9 + i * 0.42, 2.8); g.add(taruh(pot(0.02 + (i % 3) * 0.03, [0x5f9a4a, 0x4a8a52, 0x77a84a][i % 3], [0xe2574c, undefined, 0xf0b93a, undefined, 0xe88ab0][i]), q)); colliders.push({ x: q.x, z: q.z, hw: 0.13, hd: 0.13, rot: N.rot, h: walkHeight(q.x, q.z) + 0.4, y0: 0 }); }
  const t = TUNGKU.di; g.add(taruh(rakit([...[0, 2.1, 4.2].map((a): [THREE.BufferGeometry, number] => [new THREE.SphereGeometry(0.06, 7, 5).translate(Math.cos(a) * 0.11, 0.035, Math.sin(a) * 0.11), 0x8a8680]), [silinder(0.09, 0.12, 0.1, 0, 0.13, 0, 12), 0x9a9ea6], [silinder(0.105, 0.105, 0.006, 0, 0.176, 0, 12), 0x5f8f4a], [silinder(0.055, 0.075, 0.05, 0.27, 0.025, 0.12, 10), 0xd8a24a], [silinder(0.055, 0.075, 0.05, 0.22, 0.025, -0.18, 10), 0xc8604a]]), t));
  g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); scene.add(g); return g;
}
