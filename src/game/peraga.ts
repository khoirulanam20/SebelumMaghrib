import * as THREE from 'three';
import { soft } from '../core/materials';
import { makeVehicle } from '../actors/vehicles';
import { TEMPAT, DESA, HALTE, diTapak, padaJalan, walkHeight } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import { bersihkan, kotak, rakit, silinder } from './kegiatan/benda';

// Benda cerita yang muncul dan hilang menurut keadaan: senter Mbah, toples permen, papan tutup, dan angkot pembuka.

/** Senter Mbah: berkas cahaya dan lingkaran terang di tanah. Tanpa lampu sungguhan, supaya tidak memberatkan. */
export class Senter {
  private g = new THREE.Group(); private bulat: THREE.Mesh;
  constructor(scene: THREE.Scene) {
    // warna titik memudar ke hitam: dengan campuran aditif, tepinya jadi halus
    const pudar = (g: THREE.BufferGeometry, k: (x: number, y: number, z: number) => number) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.max(0, k(p.getX(i), p.getY(i), p.getZ(i))), i * 3, i * 3 + 3); return g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
    const terang = (o: number, sisi: THREE.Side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color: 0xffe9a8, vertexColors: true, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: sisi, fog: false });
    const berkas = new THREE.Mesh(pudar(new THREE.ConeGeometry(1.05, 5, 28, 10, true).translate(0, -2.5, 0).rotateX(-Math.PI / 2), (_x, _y, z) => Math.max(0, 1 - z / 4.8) ** 1.5), terang(0.2)); berkas.position.set(-0.2, 0.95, 0.3); berkas.rotation.x = 0.17;
    this.bulat = new THREE.Mesh(pudar(new THREE.RingGeometry(0.001, 1.6, 32, 8).rotateX(-Math.PI / 2), (x, _y, z) => 1 - (Math.hypot(x, z) / 1.6) ** 2).scale(1, 1, 1.5), terang(0.45)); this.bulat.position.set(-0.2, 0.05, 4.6);
    const badan = rakit([[silinder(0.022, 0.03, 0.2, 0, 0, 0, 10).rotateX(Math.PI / 2), 0x9aa3a8]]); badan.position.set(-0.2, 0.95, 0.28); this.g.add(berkas, this.bulat, badan); this.g.visible = false; scene.add(this.g);
  }
  /** `nyala` false = padam. */
  update(nyala: boolean, x: number, z: number, yaw: number, t: number) {
    this.g.visible = nyala; if (!nyala) return;
    const goyang = Math.sin(t * 0.9) * 0.35; this.g.position.set(x, walkHeight(x, z), z); this.g.rotation.y = yaw + goyang;
  }
}

/** Toples permen di meja warung. Isinya berkurang kalau Farel mengambilnya. */
export class Toples {
  private permen: THREE.InstancedMesh; private kertas: THREE.Group; private tutup: THREE.Group;
  constructor(scene: THREE.Scene) {
    const W = TEMPAT.warung, g = new THREE.Group(), q = diTapak(W, LETAK_TOPLES[0], LETAK_TOPLES[2]); g.position.set(q.x, LETAK_TOPLES[1], q.z); g.rotation.y = W.rot; scene.add(g);
    const kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.27, 20, 1, true).translate(0, 0.135, 0), new THREE.MeshPhysicalMaterial({ color: 0xdff2f4, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    g.add(kaca, rakit([[silinder(0.14, 0.14, 0.04, 0, 0.29, 0, 20), 0xc8402f], [silinder(0.13, 0.13, 0.015, 0, 0.008, 0, 20), 0xbfd9dc]]));
    this.permen = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.017, 0.03, 3, 8), soft({}), 90); const o = new THREE.Object3D(), w = [0xfaf3e2, 0x7cc0e8, 0xf3b6c4].map((c) => new THREE.Color(c));
    for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 0.105 * Math.sqrt(((i * 7) % 15) / 15); o.position.set(Math.cos(a) * r, 0.03 + Math.floor(i / 15) * 0.037, Math.sin(a) * r); o.rotation.set(i, i * 1.7, 0); o.updateMatrix(); this.permen.setMatrixAt(i, o.matrix); this.permen.setColorAt(i, w[i % 3]); } g.add(this.permen);
    const papan = (teks: string[], lebar: number, tinggi: number, latar: string) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * tinggi) / lebar); const k = c.getContext('2d')!; k.fillStyle = latar; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#3a241b'; k.textAlign = 'center'; k.textBaseline = 'middle';
      k.font = `800 ${Math.round((c.height / teks.length) * 0.62)}px "Baloo 2", sans-serif`; teks.forEach((t, i) => k.fillText(t, 128, (c.height * (i + 0.55)) / teks.length, 240)); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4;
      const m = new THREE.Group(); m.add(rakit([[kotak(lebar, tinggi, 0.012), 0x8a6844]]), new THREE.Mesh(new THREE.PlaneGeometry(lebar * 0.96, tinggi * 0.92).translate(0, 0, 0.0075), soft({ map: x }))); return m;
    };
    this.kertas = papan(['PERMEN', 'TINGGAL DIKIT'], 0.3, 0.17, '#fbf3dc'); this.kertas.position.set(-0.34, 0.09, 0.1); this.kertas.rotation.x = -0.2; g.add(this.kertas);
    this.tutup = papan(['TUTUP'], 0.72, 0.28, '#f3e4c0'); const d = diTapak(W, 0, 2.62); this.tutup.position.set(d.x, 1.62, d.z); this.tutup.rotation.y = W.rot; scene.add(this.tutup);
  }
  update(sedikit: boolean, tutup: boolean) { this.permen.count = sedikit ? 9 : 90; this.kertas.visible = sedikit; this.tutup.visible = tutup; }
}
/** Letak toples di warung: u, tinggi, v. */
export const LETAK_TOPLES: [number, number, number] = [0.98, 1.115, 1.08];

/** Angkot yang menurunkan Farel, lalu pergi ke arah kota. */
export class AngkotPembuka {
  private g: THREE.Group; private s: number; private v = 0; private roda: THREE.Object3D[] = [];
  constructor(private scene: THREE.Scene) {
    const k = makeVehicle('angkot', 0x2f7fc4); this.g = k.g; this.s = dekatDi(DESA, HALTE.x, HALTE.z).s + 1;
    for (const [x, y, z] of k.roda) { const m = rakit([[silinder(y, y, 0.2, 0, 0, 0, 18).rotateZ(Math.PI / 2), 0x26272b], [silinder(y * 0.55, y * 0.55, 0.215, 0, 0, 0, 14).rotateZ(Math.PI / 2), 0xb9bec2]]); m.position.set(x, y, z); this.g.add(m); this.roda.push(m); }
    scene.add(this.g); this.taruh();
  }
  private taruh() { const p = padaJalan(DESA, this.s, 1.4), q = padaJalan(DESA, this.s + 0.5, 1.4); this.g.position.set(p.x, walkHeight(p.x, p.z), p.z); this.g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); }
  /** Mengembalikan false kalau sudah jauh dan boleh dibuang. */
  update(dt: number, jalan: boolean) { if (jalan) this.v = Math.min(9, this.v + dt * 2.6); this.s += this.v * dt; this.taruh(); for (const r of this.roda) r.rotation.x += (this.v * dt) / r.position.y; return this.s < DESA.panjang - 6 && this.v < 9 + 1; }
  buang() { this.scene.remove(this.g); bersihkan(...(this.roda as THREE.Mesh[])); }
}
