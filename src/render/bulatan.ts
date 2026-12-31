import * as THREE from 'three';
import { TEDUH, bahanTapak } from './tapakBenda';

const MAKS = 160, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), ATAS = new THREE.Vector3(0, 1, 0);
/** Satu bayangan lonjong di tanah: letak, separuh lebar, separuh panjang, arah hadap, dan gelapnya (0 sampai 1). */
export type Bulat = [x: number, y: number, z: number, rx: number, rz: number, yaw: number, kuat: number];
/** Bayangan di bawah telapak kaki, roda, dan hewan. Tanpa ini mereka tampak melayang, juga saat bayangan mataharinya jatuh jauh. */
export class Bulatan {
  private mesh: THREE.InstancedMesh | null = null; private warna = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 4), 4);
  constructor(private scene: THREE.Scene) {}
  /** null = sembunyikan. */
  atur(isi: Iterable<Bulat> | null) {
    if (!isi) { if (this.mesh) this.mesh.visible = false; return; }
    const im = (this.mesh ??= this.buat()); let n = 0;
    for (const [x, y, z, rx, rz, yaw, kuat] of isi) { if (n === MAKS) break; if (kuat < 0.02) continue; im.setMatrixAt(n, m.compose(p.set(x, y + 0.018, z), q.setFromAxisAngle(ATAS, yaw), s.set(rx, 1, rz))); this.warna.setXYZW(n++, ...TEDUH, kuat); }
    im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = this.warna.needsUpdate = true;
  }
  private buat() {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.warna.setUsage(THREE.DynamicDrawUsage); g.setAttribute('color', this.warna);
    const im = new THREE.InstancedMesh(g, bahanTapak(), MAKS); im.frustumCulled = false; im.name = 'bulatan'; im.renderOrder = -0.4; this.scene.add(im); return im;
  }
}
