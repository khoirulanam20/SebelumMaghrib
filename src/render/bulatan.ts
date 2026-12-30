import * as THREE from 'three';

const MAKS = 24, m = new THREE.Matrix4(), datar = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
/** Bayangan bulat di bawah tokoh, untuk tingkat grafis tanpa bayangan asli. Tanpa ini kakinya tampak melayang. */
export class Bulatan {
  private mesh: THREE.InstancedMesh | null = null;
  constructor(private scene: THREE.Scene) {}
  /** `isi` = letak kaki dan jari-jarinya; null = sembunyikan. */
  atur(isi: Iterable<[x: number, y: number, z: number, r: number]> | null) {
    if (!isi) { if (this.mesh) this.mesh.visible = false; return; }
    const im = (this.mesh ??= this.buat()); let n = 0;
    for (const [x, y, z, r] of isi) { if (n === MAKS) break; m.makeScale(r, 1, r).multiply(datar).setPosition(x, y + 0.025, z); im.setMatrixAt(n++, m); }
    im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true;
  }
  private buat() {
    const N = 32, d = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) { const a = Math.max(0, 1 - Math.hypot((i % N) - 15.5, Math.floor(i / N) - 15.5) / 15); d[i * 4 + 3] = 125 * a * a * (3 - 2 * a); }
    const map = new THREE.DataTexture(d, N, N); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAKS);
    im.frustumCulled = false; im.name = 'bulatan'; this.scene.add(im); return im;
  }
}
