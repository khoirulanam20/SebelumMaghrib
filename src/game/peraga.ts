import * as THREE from 'three';
import { KANVAS, soft } from '../core/materials';
import { makeVehicle } from '../actors/vehicles';
import { DINGKLIK, PLACES, TEMPAT, diTapak, walkHeight } from '../world/layout';
import { bendaHalus } from '../world/bendaHalus';
import { helaiBulu, kotak, rakit, silinder } from './kegiatan/benda';
import type { Titipan } from './kegiatan/jenis';
import { BUKU, bukuDi } from './lakonHari2';
import type { Rig } from '../actors/rig';
import { Loop } from '../core/audio';
import { Rakit } from '../core/rakit';

// Benda cerita yang muncul dan hilang menurut keadaan: senter Mbah, toples permen, papan tutup, bulu ayam, dan angkot pembuka.

/** Senter Mbah: berkas cahaya dan lingkaran terang di tanah. Tanpa lampu sungguhan, supaya tidak memberatkan. */
export class Senter {
  private berkas: THREE.Mesh; private badan: THREE.Object3D; private g = new THREE.Group(); private bulat: THREE.Mesh;
  constructor(scene: THREE.Scene) {
    // warna titik memudar ke hitam: dengan campuran aditif, tepinya jadi halus
    const pudar = (g: THREE.BufferGeometry, k: (x: number, y: number, z: number) => number) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.max(0, k(p.getX(i), p.getY(i), p.getZ(i))), i * 3, i * 3 + 3); return g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
    const terang = (o: number, sisi: THREE.Side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color: 0xffe9a8, vertexColors: true, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: sisi, fog: false });
    const berkas = new THREE.Mesh(pudar(new THREE.ConeGeometry(1.05, 5, 28, 10, true).translate(0, -2.5, 0).rotateX(-Math.PI / 2), (_x, _y, z) => Math.max(0, 1 - z / 4.8) ** 1.5), terang(0.2)); berkas.position.set(-0.2, 0.95, 0.3); berkas.rotation.x = 0.17; this.berkas = berkas;
    this.bulat = new THREE.Mesh(pudar(new THREE.RingGeometry(0.001, 1.6, 32, 8).rotateX(-Math.PI / 2), (x, _y, z) => 1 - (Math.hypot(x, z) / 1.6) ** 2).scale(1, 1, 1.5), terang(0.45)); this.bulat.position.set(-0.2, 0.05, 4.6);
    const badan = bendaHalus('senter'); badan.geometry.rotateX(-Math.PI / 2); badan.position.set(-0.2, 0.95, 0.28); this.badan = badan; this.g.add(berkas, this.bulat, badan); this.g.visible = false; scene.add(this.g);
  }
  padam() { this.g.visible = false; }
  /** Dipegang Farel: badannya tepat di genggamannya, dan cahayanya jatuh di depan kakinya. */
  tangan(di: THREE.Vector3, yaw: number, nyala: boolean) {
    const s = Math.sin(yaw), c = Math.cos(yaw), b = this.badan.position, g = this.g; g.visible = true; g.rotation.y = yaw; g.position.set(di.x - b.x * c - b.z * s, di.y - b.y, di.z + b.x * s - b.z * c);
    this.berkas.visible = this.bulat.visible = nyala; const l = 3.9, x = g.position.x + b.x * c + l * s, z = g.position.z - b.x * s + l * c; this.bulat.position.set(b.x, Math.max(...[-1.1, 0, 1.1].map((q) => walkHeight(x + q * s, z + q * c))) - g.position.y + 0.05, l);
  }
  /** `nyala` false = padam. `tunduk` = disorotkan ke tanah, supaya tidak mengenai wajah orang di depannya. */
  update(nyala: boolean, x: number, z: number, yaw: number, t: number, tunduk: boolean) {
    this.g.visible = nyala; if (!nyala) return;
    this.berkas.visible = !tunduk; this.badan.visible = !tunduk; /* sedang digenggam di adegannya */ this.bulat.position.z = tunduk ? 0.55 : 4.6; this.bulat.scale.setScalar(tunduk ? 0.45 : 1);
    const goyang = tunduk ? 0 : Math.sin(t * 0.9) * 0.35; this.g.position.set(x, walkHeight(x, z), z); this.g.rotation.y = yaw + goyang;
  }
}

/** Permen Aksara kecil: badannya berpita putih, kedua ujung kertasnya dipelintir. */
function bungkusPermen() { const r = new Rakit(); r.tambah(new THREE.CapsuleGeometry(0.0155, 0.016, 3, 8, 3).rotateZ(Math.PI / 2), (x, _y, _z, c) => { c.set(Math.abs(x) < 0.006 ? 0xffffff : 0xe6e0dc); }); for (const s of [-1, 1]) r.tambah(new THREE.ConeGeometry(0.0125, 0.015, 6, 1, true).rotateZ(s * Math.PI / 2), 0xffffff, [s * 0.0285, 0, 0]); return r.jadi(); }
/** Toples permen di meja warung. Isinya berkurang kalau Farel mengambilnya. */
export class Toples {
  private permen: THREE.InstancedMesh; private kertas: THREE.Group;
  constructor(scene: THREE.Scene) {
    const W = TEMPAT.warung, g = new THREE.Group(), q = diTapak(W, LETAK_TOPLES[0], LETAK_TOPLES[2]); g.position.set(q.x, LETAK_TOPLES[1], q.z); g.rotation.y = W.rot; scene.add(g);
    const kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.27, 20, 1, true).translate(0, 0.135, 0), new THREE.MeshPhysicalMaterial({ color: 0xdff2f4, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    g.add(kaca, rakit([[silinder(0.14, 0.14, 0.04, 0, 0.29, 0, 20), 0xc8402f], [silinder(0.13, 0.13, 0.015, 0, 0.008, 0, 20), 0xbfd9dc]]));
    this.permen = new THREE.InstancedMesh(bungkusPermen(), soft({ vertexColors: true }), 90); const o = new THREE.Object3D(), w = [0xfaf3e2, 0x7cc0e8, 0xf3b6c4].map((c) => new THREE.Color(c));
    for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 0.092 * Math.sqrt(((i * 7) % 15) / 15); o.position.set(Math.cos(a) * r, 0.03 + Math.floor(i / 15) * 0.037, Math.sin(a) * r); o.rotation.set(i, i * 1.7, 0); o.updateMatrix(); this.permen.setMatrixAt(i, o.matrix); this.permen.setColorAt(i, w[i % 3]); } g.add(this.permen);
    const papan = (teks: string[], lebar: number, tinggi: number, latar: string) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * tinggi) / lebar); const k = c.getContext('2d', KANVAS)!; k.fillStyle = latar; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#3a241b'; k.textAlign = 'center'; k.textBaseline = 'middle';
      k.font = `800 ${Math.round((c.height / teks.length) * 0.62)}px "Baloo 2", sans-serif`; teks.forEach((t, i) => k.fillText(t, 128, (c.height * (i + 0.55)) / teks.length, 240)); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4;
      const m = new THREE.Group(); m.add(rakit([[kotak(lebar, tinggi, 0.012), 0x8a6844]]), new THREE.Mesh(new THREE.PlaneGeometry(lebar * 0.96, tinggi * 0.92).translate(0, 0, 0.0075), soft({ map: x }))); return m;
    };
    this.kertas = papan(['PERMEN', 'TINGGAL DIKIT'], 0.3, 0.17, '#fbf3dc'); this.kertas.position.set(-0.34, 0.09, 0.1); this.kertas.rotation.x = -0.2; g.add(this.kertas);
  }
  update(sedikit: boolean) { this.permen.count = sedikit ? 9 : 90; this.kertas.visible = sedikit; }
}
/** Buku utang Mbah: terbuka di meja, ditutup, lalu diselipkan di bawah kaleng kerupuk dengan ujung yang masih kelihatan. */
export class BukuUtang {
  private g = new THREE.Group(); private terbuka: THREE.Mesh; private tertutup: THREE.Mesh; private t = -1;
  constructor(scene: THREE.Scene) {
    const garis = [-1, 1].flatMap((s) => [0, 1, 2, 3, 4, 5].map((i): [THREE.BufferGeometry, number] => [kotak(0.07 - (i % 3) * 0.012, 0.0008, 0.0035, s * 0.048 - 0.004, 0.0165, -0.045 + i * 0.018), 0x35508a]));
    this.terbuka = rakit([[kotak(0.206, 0.005, 0.15, 0, 0.0025), 0x7c2f2c], [kotak(0.096, 0.011, 0.14, -0.0495, 0.0105), 0xf6eed8], [kotak(0.096, 0.011, 0.14, 0.0495, 0.0105), 0xf6eed8], ...garis]);
    this.tertutup = rakit([[kotak(0.108, 0.004, 0.152, 0, 0.002), 0x7c2f2c], [kotak(0.1, 0.018, 0.144, 0.002, 0.013), 0xf6eed8], [kotak(0.108, 0.004, 0.152, 0, 0.024), 0x7c2f2c], [kotak(0.008, 0.026, 0.152, -0.052, 0.013), 0x5f2220], [kotak(0.06, 0.001, 0.04, 0.005, 0.0265, -0.02), 0xf3e4c0]]);
    this.g.add(this.terbuka, this.tertutup); this.g.visible = false; scene.add(this.g);
    const { u, v, w, d, h } = DINGKLIK, q = diTapak(TEMPAT.warung, u, v), kaki = [-1, 1].map((s): [THREE.BufferGeometry, number] => [kotak(0.035, h - 0.035, d * 0.86, s * (w / 2 - 0.055), (h - 0.035) / 2), 0x7d5a3a]);
    const b = rakit([[kotak(w, 0.035, d, 0, h - 0.0175), 0xa87b4e], [kotak(w - 0.1, 0.05, 0.025, 0, h * 0.45), 0x8a6644], ...kaki]); b.position.set(q.x, 0.18, q.z); b.rotation.y = TEMPAT.warung.rot; b.castShadow = b.receiveShadow = true; scene.add(b);
  }
  private taruh(t: number) { const q = bukuDi(t), p = diTapak(TEMPAT.warung, q.u, q.v), e = Math.min(1, t / BUKU.lama); this.g.position.set(p.x, BUKU.tinggi, p.z); this.g.rotation.y = TEMPAT.warung.rot + Math.PI - 0.08 + e * 0.4; }
  buka() { this.t = -1; this.terbuka.visible = this.g.visible = true; this.tertutup.visible = false; this.taruh(0); }
  tutup() { this.terbuka.visible = false; this.tertutup.visible = this.g.visible = true; }
  selip(langsung = false) { this.tutup(); this.t = langsung ? BUKU.lama : 0; this.taruh(this.t); }
  /** Sudah diambil dari meja. */
  hilang() { this.g.visible = false; }
  /** Sudah di tangan orang. */ ambil() { this.t = -1; this.g.visible = false; }
  /** `terselip` = di luar adegan, bukunya sudah ada di bawah kaleng. */
  update(dt: number, adegan: boolean, terselip: boolean) {
    if (!adegan) { if (terselip && !(this.g.visible && this.t >= BUKU.lama)) this.selip(true); this.g.visible = terselip; }
    if (this.t >= 0 && this.t < BUKU.lama) this.taruh((this.t = Math.min(BUKU.lama, this.t + dt)));
  }
}
/** Letak toples di warung: u, tinggi, v. */
export const LETAK_TOPLES: [number, number, number] = [0.98, 1.115, 1.08];

/** Angkot yang menurunkan Farel: menepi di depan halte pasar, lalu melanjutkan perjalanannya. */
export class AngkotPembuka implements Titipan {
  private k = makeVehicle('angkot', 0x2f7fc4); private mesin = new Loop('angkot', { ref: 6 }); private s: number; private v = 8; private berangkat = false; private putar = 0;
  constructor(scene: THREE.Scene) { this.s = 21; this.taruh(); scene.add(this.k.g); }
  get g() { return this.k.g; }
  pergi() { this.berangkat = true; }
  private taruh() { const di = (s: number) => ({ x: PLACES.halteKota.x - s, z: -1.3 - 2 * (1 - THREE.MathUtils.smoothstep(Math.abs(s), 2, 12)) }), p = di(this.s), q = di(this.s - 0.5), g = this.k.g; g.position.set(p.x, walkHeight(p.x, p.z), p.z); g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); }
  update(dt: number) {
    const g = this.k.g, yaw = g.rotation.y, y = g.position.y;
    this.v = this.berangkat ? Math.min(9, this.v + dt * 2.6) : Math.min(this.v, Math.sqrt(Math.max(0, 2 * 2.7 * this.s))); this.s -= this.v * dt; this.taruh();
    if (dt > 0) this.putar += (Math.atan2(Math.sin(g.rotation.y - yaw), Math.cos(g.rotation.y - yaw)) / dt - this.putar) * Math.min(1, dt * 8);
    this.k.maju(dt, this.v, { putar: this.putar, naik: g.position.y - y }); this.mesin.atur(0.4 + this.v * 0.05, 0.8 + this.v * 0.05, g.position); return this.s > -85;
  }
  buang() { this.mesin.henti(); this.k.buang(); }
}

/** Bulu ayam yang menempel di rambut dan bahu Farel. */
export class BuluNempel {
  private g = new THREE.Group(); private letak = [[0.17, 0.26, 0.06, 0.5], [-0.235, 0.09, -0.04, -0.9], [0.02, 0.32, -0.05, 0.2]].map(([x, y, z, r]) => ({ m: helaiBulu(), di: new THREE.Vector3(x, y, z), r })); private bahu = (['L', 'R'] as const).map((n) => ({ m: helaiBulu(), n })); private dicabut = false;
  constructor(scene: THREE.Scene) { this.g.add(...this.letak.map((q) => q.m), ...this.bahu.map((q) => q.m)); this.g.visible = false; scene.add(this.g); }
  /** Yang paling depan diambil orang. */
  cabut() { this.dicabut = true; }
  /** Dipanggil setelah badan Farel digerakkan. */
  update(c: Rig, tampak: boolean) {
    this.g.visible = tampak; if (!tampak) { this.dicabut = false; return; } const y = c.root.rotation.y;
    for (const { m, di, r } of this.letak) { c.kepala(m.position).add(V.copy(di).applyAxisAngle(ATAS, y)); m.rotation.set(0.25, y + r * 1.6, r, 'YXZ'); }
    this.letak[0].m.visible = !this.dicabut; for (const { m, n } of this.bahu) { c.bahu(n, m.position); m.position.y += 0.045; m.rotation.set(-0.7, y + (n === 'L' ? 0.8 : -1.1), n === 'L' ? 0.6 : -0.4, 'YXZ'); }
  }
}
const V = new THREE.Vector3(), ATAS = new THREE.Vector3(0, 1, 0);
