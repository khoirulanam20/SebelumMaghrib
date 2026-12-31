import * as THREE from 'three';
import { LAYER_BAYANGAN } from './bayangan';
import { benda, saring, tutupi, type Benda } from './kumpulan';
import { OcclusionBuffer, TERTUTUP, occluders } from './occlusion';

/** Benda setinggi ini atau kurang tidak membuat bayangan kalau lebih jauh dari `JAUH` meter dari kamera. */
const KECIL = 1.2, JAUH = 22;
interface Unit { root: THREE.Object3D; meshes: THREE.Mesh[]; box: THREE.Box3; moves: boolean; hidden: boolean; kecil: boolean; benda?: Benda }

/** Melewati benda yang ada di dalam pandangan tetapi tertutup bangunan. Benda yang tidak terdaftar selalu digambar. */
export class Culling {
  enabled = true; readonly buffer = new OcclusionBuffer(); readonly units: Unit[] = [];
  readonly stats = { hidden: 0, ms: 0 };
  private vp = new THREE.Matrix4(); private pandangan = new THREE.Frustum();

  /** `skip` = benda yang tidak boleh dibuang, misalnya tokoh pemain. */
  constructor(scene: THREE.Scene, private sun: THREE.DirectionalLight, skip: THREE.Object3D[]) {
    scene.updateMatrixWorld(true);
    // yang tidak terlihat tidak perlu dihitung letaknya, dan hamparan rumput tidak pernah pindah
    scene.updateMatrixWorld = (paksa) => { for (const o of scene.children) if (o.visible) o.updateMatrixWorld(paksa); };
    for (const o of scene.children) if ((o as THREE.InstancedMesh).isInstancedMesh) o.matrixAutoUpdate = false;
    // kamera bayangan hanya melihat layer 1. Benda tertutup dilepas dari layer 0, jadi bayangannya tetap ada
    sun.shadow.camera.layers.set(LAYER_BAYANGAN); scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.layers.enable(LAYER_BAYANGAN); });
    for (const o of scene.children) {
      if (skip.includes(o) || !o.layers.isEnabled(0) || (o as THREE.BatchedMesh).isBatchedMesh) continue;
      const mesh = o as THREE.Mesh, meshes: THREE.Mesh[] = [];
      if (mesh.isMesh) {
        if ((mesh.material as THREE.Material).type === 'ShaderMaterial') continue; // kubah langit
        const im = mesh as THREE.InstancedMesh, box = new THREE.Box3();
        if (im.isInstancedMesh) { im.computeBoundingBox(); box.copy(im.boundingBox!).expandByScalar(0.3); /* goyangan angin */ }
        else { mesh.geometry.computeBoundingBox(); box.copy(mesh.geometry.boundingBox!); }
        this.units.push({ root: o, meshes: [mesh], box: box.applyMatrix4(mesh.matrixWorld), moves: false, hidden: false, kecil: false });
      } else {
        // tokoh, hewan, kendaraan: grup dengan bayangan. Kotaknya berlaku untuk semua arah hadap, dengan sisa untuk ayunan tangan dan kaki.
        let cast = false; o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { meshes.push(m); cast ||= m.castShadow; } });
        if (!cast) continue;
        const b = new THREE.Box3().setFromObject(o), p = o.position, r = Math.hypot(Math.max(b.max.x - p.x, p.x - b.min.x), Math.max(b.max.z - p.z, p.z - b.min.z)) + 0.3;
        this.units.push({ root: o, meshes, box: new THREE.Box3(new THREE.Vector3(-r, b.min.y - p.y - 0.2, -r), new THREE.Vector3(r, b.max.y - p.y + 0.3, r)), moves: true, hidden: false, kecil: b.max.y - b.min.y <= KECIL });
      }
    }
    // rumah dan perabot digambar lewat BatchedMesh, tapi tetap diperiksa satu per satu
    for (const b of benda) if (!b.kecil) { const root = new THREE.Object3D(); root.name = b.nama; this.units.push({ root, meshes: [], box: b.nama === 'tumbuhan' ? b.box.clone().expandByScalar(0.8) : b.box, moves: false, hidden: false, kecil: false, benda: b }); }
  }

  set(u: Unit, hidden: boolean) {
    if (u.hidden === hidden) return;
    u.hidden = hidden; if (u.benda) tutupi(u.benda, hidden); for (const m of u.meshes) hidden ? m.layers.disable(0) : m.layers.enable(0);
  }

  /** Untuk menggambar dari kamera lain (pantulan air): semua yang ada di pandangannya ditampilkan, tanpa memeriksa yang tertutup. */
  semua(camera: THREE.Camera) { saring(this.pandangan.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), this.sun); for (const u of this.units) this.set(u, false); }

  /** Panggil setelah kamera bergerak dan sebelum menggambar. */
  update(camera: THREE.PerspectiveCamera) {
    this.stats.hidden = 0;
    for (const u of this.units) if (u.kecil) { const near = u.root.position.distanceToSquared(camera.position) < JAUH * JAUH; for (const m of u.meshes) near ? m.layers.enable(LAYER_BAYANGAN) : m.layers.disable(LAYER_BAYANGAN); }
    camera.updateMatrixWorld(); this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    saring(this.pandangan.setFromProjectionMatrix(this.vp), this.sun);
    if (!this.enabled) { for (const u of this.units) this.set(u, false); this.stats.ms = 0; return; }
    const t = performance.now(), b = this.buffer;
    b.draw(occluders, this.vp.elements, camera.position);
    for (const u of this.units) {
      if (!u.root.visible || u.benda?.tampil === 'tidak' || u.benda?.terlihat === false) continue;
      const { min, max } = u.box, p = u.root.position, x = u.moves ? p.x : 0, y = u.moves ? p.y : 0, z = u.moves ? p.z : 0;
      const hidden = b.test(min.x + x, min.y + y, min.z + z, max.x + x, max.y + y, max.z + z) === TERTUTUP;
      this.set(u, hidden); if (hidden) this.stats.hidden++;
    }
    this.stats.ms = performance.now() - t;
  }
}
