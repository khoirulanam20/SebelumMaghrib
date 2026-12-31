import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft } from '../../core/materials';
import type { Player } from '../../actors/player';
import type { Kid } from '../../actors/kid';
import { walkHeight } from '../../world/layout';

const bahan = soft({ vertexColors: true });
/** Rakit benda kecil dari beberapa bentuk berwarna jadi satu mesh. */
export function rakit(bagian: [THREE.BufferGeometry, number][]) {
  const m = new THREE.Mesh(mergeGeometries(bagian.map(([g, w]) => {
    const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, c = new THREE.Color(w), a = new Float32Array(n * 3);
    q.deleteAttribute('uv'); for (let i = 0; i < n; i++) c.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q;
  })), bahan);
  m.castShadow = true; return m;
}
export const kotak = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const silinder = (r0: number, r1: number, h: number, x = 0, y = 0, z = 0, seg = 10) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y, z);

/** Sandal jepit yang terlepas dari kaki Farel: bentuk dan warnanya diambil dari yang sedang dipakai. */
export function sandal(farel: Kid) { const m = new THREE.Mesh(farel.bentukSandal(), bahan); m.castShadow = true; return m; }
/** Seikat petasan buatan Dafa. */
export function petasan() {
  const b: [THREE.BufferGeometry, number][] = [[-0.024, 0], [0.024, 0], [0, 0.04], [0, -0.04]].flatMap(([x, z], i): [THREE.BufferGeometry, number][] => [[silinder(0.02, 0.02, 0.13, x, 0.05, z), i % 2 ? 0xd83a2c : 0xc22f24], [silinder(0.003, 0.003, 0.05, x, 0.135, z, 5), 0x6b5a3a]]);
  return rakit([...b, [silinder(0.058, 0.058, 0.02, 0, 0.05, 0, 14), 0xf0c84a]]);
}
/** Gimbot milik Farel, baterainya habis. Layarnya menghadap +z. */
export function gimbot() {
  return rakit([[kotak(0.074, 0.122, 0.024), 0xb9bcc4], [kotak(0.052, 0.04, 0.003, 0, -0.028, -0.0125), 0x8d909b], [kotak(0.056, 0.006, 0.003, 0, 0.03, -0.0125), 0x8d909b], [kotak(0.058, 0.05, 0.004, 0, 0.026, 0.0125), 0x565b6e], [kotak(0.042, 0.036, 0.003, 0, 0.026, 0.0145), 0x5f6b4a], [kotak(0.024, 0.008, 0.006, -0.018, -0.022, 0.013), 0x24252b], [kotak(0.008, 0.024, 0.006, -0.018, -0.022, 0.013), 0x24252b],
    [silinder(0.0065, 0.0065, 0.006, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(0.012, -0.027, 0.014), 0xa02c50], [silinder(0.0065, 0.0065, 0.006, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(0.026, -0.018, 0.014), 0xa02c50]]);
}
/** Condongnya joran ke depan saat dipegang (radian). */
export const CONDONG_JORAN = 1.02;
/** Joran bambu dengan senar dan pelampungnya. Dipegang di titik nol, dan senarnya jatuh ke air kalau condongnya CONDONG_JORAN. */
export function joran() {
  const c = Math.cos(CONDONG_JORAN), s = Math.sin(CONDONG_JORAN), ujung = new THREE.Vector3(0, 2.6, 0), maju = 0.75, turun = 1.95, kail = new THREE.Vector3(0, 2.6 - turun * c + maju * s, turun * s + maju * c), arah = kail.clone().sub(ujung), l = arah.length();
  const senar = new THREE.CylinderGeometry(0.003, 0.003, l, 4).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize())).translate(0, 2.6, 0);
  return rakit([[silinder(0.016, 0.005, 2.6, 0, 1.3, 0, 6), 0xb98f4a], [silinder(0.02, 0.02, 0.3, 0, 0.1, 0, 8), 0x5a3b2c], [senar, 0xf4efe6], [new THREE.SphereGeometry(0.06, 12, 8).translate(kail.x, kail.y, kail.z), 0xe23f2f]]);
}
/** Titik di leher plastik garam yang digenggam, di atas titik nolnya. */
export const LEHER_GARAM = 0.105;
/** Sebungkus garam, plastiknya diikat karet. Lehernya panjang supaya masih terlihat di atas genggaman. */
export function garam() {
  return rakit([[new THREE.SphereGeometry(0.056, 14, 10).scale(1, 0.95, 0.8).translate(0, 0.012, 0), 0xf6f5f0], [silinder(0.01, 0.024, 0.03, 0, 0.076, 0, 8), 0xe6eaec], [silinder(0.012, 0.01, 0.05, 0, 0.11, 0, 8), 0xe6eaec], [silinder(0.036, 0.012, 0.03, 0, 0.15, 0, 8), 0xf0f3f4], [silinder(0.015, 0.015, 0.01, 0, 0.068, 0, 8), 0xc8322a]]);
}
const lembar = (w: number, x = 0, y = 0, a = 0): [THREE.BufferGeometry, number][] => [[kotak(0.115, 0.056, 0.0016, 0, 0.034).rotateZ(a).translate(x, y, 0), w], [kotak(0.095, 0.038, 0.0022, 0, 0.034).rotateZ(a).translate(x, y, 0), 0xe9e4cf], [silinder(0.013, 0.013, 0.0026, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(0, 0.034, 0).rotateZ(a).translate(x, y, 0), w]];
const bungkus = (w: number, h: number, d: number, warna: number, pita: number): [THREE.BufferGeometry, number][] => [[kotak(w, h, d), warna], [kotak(w * 1.01, h * 0.34, d * 1.04, 0, h * 0.12), pita]];
/** Barang dagangan di warung Mbah, uang, dan alat tulisnya. Semuanya dipegang di titik nol. */
export const DAGANGAN = {
  permen: () => rakit(([[-0.024, 0.02, 0xfaf3e2], [0.022, 0.032, 0x7cc0e8], [0.002, 0.062, 0xf3b6c4]] as const).flatMap(([x, y, w], i): [THREE.BufferGeometry, number][] => [[new THREE.CapsuleGeometry(0.013, 0.02, 3, 8).rotateZ(1.2 + i).translate(x, y, 0), w], [new THREE.ConeGeometry(0.012, 0.018, 6).rotateZ(1.2 + i + Math.PI / 2).translate(x + 0.022, y + 0.008, 0), w]])),
  kerupuk: () => rakit([[new THREE.TorusGeometry(0.048, 0.017, 6, 16).translate(0, 0.05, 0), 0xf6ead0], [new THREE.TorusGeometry(0.02, 0.013, 6, 12).translate(0.012, 0.055, 0.006), 0xfaf1dc], [kotak(0.07, 0.014, 0.018, 0, 0.05), 0xf6ead0]]),
  obatNyamuk: () => rakit([...bungkus(0.125, 0.125, 0.022, 0x2f8a54, 0xf2c23c).map(([g, w]): [THREE.BufferGeometry, number] => [g.translate(0, 0.05, 0), w]), [new THREE.TorusGeometry(0.03, 0.005, 6, 18).translate(0, 0.03, 0.013), 0xf4f0e0]]),
  teh: () => rakit(bungkus(0.085, 0.11, 0.045, 0x2f7a46, 0xd8322c).map(([g, w]) => [g.translate(0, 0.035, 0), w])),
  kopi: () => rakit([-0.02, 0.024].flatMap((x, i) => bungkus(0.05, 0.1, 0.007, 0x5a3320, 0xd8322c).map(([g, w]): [THREE.BufferGeometry, number] => [g.rotateZ(-x * 6).translate(x, 0.05, i * 0.009), w]))),
  tepung: () => rakit(bungkus(0.1, 0.15, 0.06, 0xf4f4ee, 0x2f7fc0).map(([g, w]) => [g.translate(0, 0.05, 0), w])),
  gula: () => rakit([[new THREE.SphereGeometry(0.066, 14, 10).scale(1, 1, 0.8).translate(0, 0, 0), 0xf3e6c4], [silinder(0.01, 0.026, 0.03, 0, 0.074, 0, 8), 0xe6eaec], [silinder(0.012, 0.01, 0.05, 0, 0.11, 0, 8), 0xe6eaec], [silinder(0.036, 0.012, 0.03, 0, 0.15, 0, 8), 0xf0f3f4], [silinder(0.015, 0.015, 0.01, 0, 0.068, 0, 8), 0x2f7fc0]]),
  toples: () => rakit([[silinder(0.085, 0.085, 0.14, 0, 0.1, 0, 16), 0xd6e9ec], [silinder(0.087, 0.087, 0.045, 0, 0.045, 0, 16), 0xf3c9cf], [silinder(0.092, 0.092, 0.03, 0, 0.185, 0, 16), 0xc8402f]]),
  senter: () => rakit([[silinder(0.022, 0.022, 0.15, 0, 0.02, 0, 10), 0x9aa3a8], [silinder(0.024, 0.034, 0.05, 0, -0.08, 0, 10), 0x7d868b]]),
  uang: () => rakit(lembar(0x4f9a63)), seribu: () => rakit(lembar(0x4a7db5)), tigaRibu: () => rakit([-0.35, 0, 0.35].flatMap((a, i) => lembar(0x4a7db5, 0, 0, a).map(([g, w]): [THREE.BufferGeometry, number] => [g.translate(0, 0, i * 0.003), w]))),
  pulpen: () => rakit([[silinder(0.0055, 0.0055, 0.12, 0, 0.01, 0, 8).rotateX(-0.5), 0x2a57a8], [new THREE.ConeGeometry(0.005, 0.014, 8).rotateX(Math.PI).translate(0, -0.057, 0).rotateX(-0.5), 0xe8e2d0]]),
};
/** Sehelai bulu ayam, batangnya di titik nol. */
export function helaiBulu() { return rakit([[new THREE.SphereGeometry(0.03, 8, 6).scale(0.62, 2.2, 0.14).translate(0, 0.07, 0), 0xfaf0dc], [silinder(0.0025, 0.0025, 0.05, 0, 0, 0, 5), 0xd8c49a]]); }
/** Sapu lidi. Pegangannya di titik nol, ujungnya ke bawah. */
export function sapuLidi() {
  const bagian: [THREE.BufferGeometry, number][] = [[silinder(0.02, 0.02, 0.22, 0, -0.02, 0, 8), 0x7a4a2a]];
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.012 + (i % 4) * 0.009; bagian.push([new THREE.CylinderGeometry(0.004, 0.003, 0.72, 4).translate(0, -0.36, 0).rotateZ(Math.cos(a) * r * 5).rotateX(Math.sin(a) * r * 5).translate(0, -0.06, 0), i % 3 ? 0xc79a5a : 0xa97c42]); }
  return rakit(bagian);
}
/** Titik-titik kecil yang jatuh lalu diam: jagung, bulu ayam. */
export class Taburan {
  readonly mesh: THREE.InstancedMesh; private p: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; dasar: number }[] = []; private i = 0; private o = new THREE.Object3D();
  constructor(scene: THREE.Scene, geo: THREE.BufferGeometry, warna: number, private n: number, private berat = 9) {
    this.mesh = new THREE.InstancedMesh(geo, soft({ color: warna, side: THREE.DoubleSide }), n); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, this.o.matrix);
  }
  lempar(x: number, y: number, z: number, arah: number, jumlah: number, laju: number, dasar: number) {
    for (let k = 0; k < jumlah; k++) { const a = arah + (Math.random() - 0.5) * 1.5, v = laju * (0.5 + Math.random() * 0.7); this.p[this.i++ % this.n] = { x, y, z, vx: Math.sin(a) * v, vy: 1 + Math.random() * 1.4, vz: Math.cos(a) * v, r: Math.random() * 6, dasar }; }
  }
  update(dt: number) {
    this.p.forEach((q, i) => {
      if (q.y > q.dasar) { q.vy -= this.berat * dt; const h = this.berat < 5 ? Math.exp(-dt * 2) : 1; q.vx *= h; q.vz *= h; if (h < 1) q.vy = Math.max(q.vy, -0.7); q.x += q.vx * dt; q.y = Math.max(q.dasar, q.y + q.vy * dt); q.z += q.vz * dt; q.r += dt * 3; }
      this.o.position.set(q.x, q.y + 0.012, q.z); this.o.rotation.set(q.r, q.r * 1.7, 0); this.o.scale.setScalar(1); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  buang() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
/** Menaruh pemain tepat di satu titik, termasuk badannya, walau di situ ada benda padat. */
export function berdiri(p: Player, x: number, z: number, yaw: number) { p.pos.set(x, walkHeight(x, z), z); p.yaw = yaw; p.terpaku = true; p.char.root.position.copy(p.pos); p.char.root.rotation.set(0, yaw, 0); }
export const bersihkan = (...m: THREE.Mesh[]) => { for (const q of m) { q.removeFromParent(); q.geometry.dispose(); } };
