import * as THREE from 'three';
import { Rakit, type Cat } from '../core/rakit';
import { soft } from '../core/materials';
import { alfaKulit, pasangKulitPolos, type Kulit } from '../render/kulitBenda';
import { daftar } from '../render/kumpulan';
import { rng, type Builder } from './builder';

/**
 * Barang dagangan dan perabot pasar. Tiap jenis dibentuk sekali (lengkap dan kasar), lalu digandakan lewat render/kumpulan.ts,
 * jadi ratusan barang digambar dalam satu perintah. Asal setiap barang di (0, 0, 0), y = alas.
 */
type V3 = [number, number, number];
const HIJAU = [0x4f8f3a, 0x6aa845, 0x3f7a35], ANYAM = 0xc49a5c, ANYAM2 = 0xa87f45, KAYU = 0x9a6a3e, KERTAS = 0xf3ead0;

/** Alat gambar kecil di atas Rakit. `kasar` = versi untuk jarak jauh. */
class Alat {
  readonly r = new Rakit(); private a: () => number;
  constructor(readonly kasar: boolean, benih: number) { this.a = rng(benih); this.r.alfa = 1; }
  /** Bagian berikutnya berkulit cat tangan seperti rumah: cat mengelupas, besi berkarat, kain bernoda. null = polos (dagangan). */
  kulit(nama: Kulit | null) { this.r.alfa = nama ? alfaKulit(nama) : 1; }
  acak(a = 0, c = 1) { return a + this.a() * (c - a); }
  bulat(rad: number, x: number, y: number, z: number, cat: Cat, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) { this.r.tambah(this.kasar ? new THREE.SphereGeometry(rad, 5, 3) : new THREE.SphereGeometry(rad, 8, 6), cat, [x, y, z], rot, s); }
  tabung(r0: number, r1: number, h: number, x: number, y: number, z: number, cat: Cat, seg = 10, rot: V3 = [0, 0, 0]) { this.r.tambah(new THREE.CylinderGeometry(r1, r0, h, this.kasar ? Math.min(6, seg) : seg), cat, [x, y + h / 2, z], rot); }
  kotak(w: number, h: number, d: number, x: number, y: number, z: number, cat: Cat, rot: V3 = [0, 0, 0]) { this.r.kotak(w, h, d, x, y + h / 2, z, cat, rot); }
  batang(a: V3, c: V3, rad: number, cat: Cat, seg = 6) {
    const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    this.r.tambah(new THREE.CylinderGeometry(rad, rad, d.length(), this.kasar ? 3 : seg, 1, true), cat, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], [e.x, e.y, e.z]);
  }
  tampah(rad = 0.36) { this.tabung(rad * 0.86, rad, 0.07, 0, 0, 0, (x, _y, z, c) => c.set(Math.hypot(x, z) > rad * 0.93 ? ANYAM2 : ANYAM), 14); }
  bakul(rad = 0.3, h = 0.3) { this.tabung(rad * 0.72, rad, h, 0, 0, 0, (_x, y, _z, c) => c.set(y > h * 0.9 ? ANYAM2 : ANYAM), 12); }
  peti(w = 0.62, d = 0.42, h = 0.24) {
    for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { this.kotak(w, h * 0.38, 0.02, 0, 0.02 + i * h * 0.5, (s * d) / 2, KAYU); this.kotak(0.02, h * 0.38, d, (s * w) / 2, 0.02 + i * h * 0.5, 0, KAYU); } }
    this.kotak(w, 0.02, d, 0, 0, 0, 0x6f4a2a);
  }
  /** Tumpukan buah berbentuk gunungan di atas alas bundar. */
  gunung(rad: number, buah: number, y: number, warna: number[], s: V3 = [1, 1, 1]) {
    for (let lapis = 0; lapis < 4; lapis++) {
      const R = rad - lapis * buah * 1.05; if (R < 0) break;
      const n = Math.max(1, Math.floor((6.283 * R) / (buah * 2.02)));
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + lapis * 0.5; this.bulat(buah * this.acak(0.92, 1.08), Math.cos(a) * R, y + buah * 0.8 + lapis * buah * 1.45, Math.sin(a) * R, warna[Math.floor(this.acak() * warna.length)], s, [this.acak(0, 3), this.acak(0, 3), 0]); }
      if (lapis === 0 && !this.kasar) this.bulat(rad * 0.7, 0, y + buah * 0.6, 0, warna[0], [1, 0.5, 1]);
    }
  }
}
const PAKAIAN = [0xd8483a, 0x3a74b8, 0xf2c23c, 0x4fa362, 0xe88aa8, 0xf4efe6, 0x7a5ab0, 0xe8893c, 0x33414f, 0x7fc4c0];
/** Baju tampak depan, digantung: badan, lengan, dan leher dari satu bidang yang ditebalkan. */
const baju = (k: Alat, x: number, y: number, z: number, warna: number, s: number, rot = 0) => {
  const g = new THREE.Shape(([[-0.07, 0], [-0.2, -0.03], [-0.34, -0.2], [-0.26, -0.27], [-0.19, -0.19], [-0.2, -0.6], [0.2, -0.6], [0.19, -0.19], [0.26, -0.27], [0.34, -0.2], [0.2, -0.03], [0.07, 0], [0, -0.05]] as const).map(([a, b]) => new THREE.Vector2(a * s, b * s)));
  k.r.tambah(new THREE.ExtrudeGeometry(g, { depth: 0.03, bevelEnabled: false }), warna, [x, y, z], [0, rot, 0]);
  if (!k.kasar) k.batang([x, y - 0.04, z], [x, y + 0.07, z], 0.006, 0x8d9299);
};

/** Sepasang roda gerobak di kiri kanan badan. `z` = setengah lebar badan. */
function rodaGerobak(k: Alat, x: number, z: number, ruji: number, R = 0.32) {
  k.kulit('besi'); for (const s of [-1, 1]) { k.r.tambah(new THREE.TorusGeometry(R, 0.026, k.kasar ? 3 : 6, k.kasar ? 9 : 18), 0x26262a, [x, R + 0.026, s * z]); for (let i = 0; i < 4; i++) k.kotak(0.018, R * 1.95, 0.018, x, 0.034, s * z, ruji, [0, 0, (i * Math.PI) / 4]); k.tabung(0.04, 0.04, 0.05, x, R, s * z, 0x8d9299, 7, [Math.PI / 2, 0, 0]); } k.kulit(null);
}

const BENTUK: Record<string, (k: Alat) => void> = {
  tomat: (k) => { k.tampah(); k.gunung(0.27, 0.05, 0.06, [0xd8402c, 0xe0582f, 0xc93a26], [1, 0.85, 1]); },
  cabai: (k) => { k.tampah(); const n = k.kasar ? 14 : 60; for (let i = 0; i < n; i++) { const a = k.acak(0, 6.28), d = 0.29 * Math.sqrt(k.acak()), y = 0.07 + (0.29 - d) * 0.45 * k.acak(0.6, 1); k.r.tambah(new THREE.ConeGeometry(k.kasar ? 0.03 : 0.014, k.kasar ? 0.18 : 0.13, 4), i % 5 ? 0xcf2f22 : 0x5f9a35, [Math.cos(a) * d, y, Math.sin(a) * d], [1.4, k.acak(0, 6.28), 0]); } k.bulat(0.24, 0, 0.07, 0, 0xb52a1f, [1, 0.4, 1]); },
  bawang: (k) => { k.tampah(); k.gunung(0.28, 0.036, 0.06, [0x9a3f58, 0xb05a70, 0x7f3148]); },
  bawang_putih: (k) => { k.bakul(0.28, 0.2); k.gunung(0.21, 0.042, 0.17, [0xf1ead8, 0xe6dcc4]); },
  kentang: (k) => { k.bakul(0.32, 0.26); k.gunung(0.24, 0.06, 0.22, [0xc9a366, 0xb88f52, 0xd6b47c], [1.2, 0.85, 0.95]); },
  kol: (k) => { k.peti(0.78, 0.5, 0.2); for (const [x, y, z] of [[-0.24, 0.24, -0.1], [0.02, 0.24, 0.1], [0.26, 0.24, -0.08], [-0.12, 0.42, 0], [0.14, 0.42, 0.02]]) { k.bulat(0.14, x, y, z, (_x, _y, _z, c) => c.set(k.acak() < 0.5 ? 0xb8d088 : 0xa3c173), [1, 0.85, 1]); } },
  wortel: (k) => { k.kotak(0.62, 0.02, 0.44, 0, 0, 0, KERTAS); for (let i = 0; i < 16; i++) { const lay = i > 9 ? 1 : 0, x = lay ? -0.2 + (i - 10) * 0.08 : -0.26 + i * 0.058; k.r.tambah(new THREE.ConeGeometry(0.03, 0.26, k.kasar ? 4 : 7), 0xe8792c, [x, 0.05 + lay * 0.05, 0.05], [1.57, 0, 0]); if (!k.kasar || i % 3 === 0) k.r.tambah(new THREE.ConeGeometry(0.03, 0.15, 4), HIJAU[i % 3], [x, 0.05 + lay * 0.05, -0.14], [-1.57, 0, 0]); } },
  sayur: (k) => { for (let i = 0; i < 8; i++) { const x = -0.3 + (i % 4) * 0.2, z = i < 4 ? -0.1 : 0.14, y = 0.05; k.tabung(0.03, 0.035, 0.2, x, y - 0.06, z, 0xb5cf86, 6, [1.35, 0, 0]); k.bulat(0.09, x + k.acak(-0.02, 0.02), y + 0.05, z - 0.15, HIJAU[i % 3], [0.95, 0.75, 1.3], [0.2, k.acak(-0.4, 0.4), 0]); if (!k.kasar) { k.bulat(0.06, x + 0.05, y + 0.08, z - 0.2, HIJAU[(i + 1) % 3], [1, 0.5, 1.2]); k.tabung(0.037, 0.037, 0.025, x, y + 0.03, z, 0xd9c37a, 6, [1.35, 0, 0]); } } },
  terong: (k) => { k.tampah(); for (let i = 0; i < 11; i++) { const a = i * 0.62; k.bulat(0.045, Math.cos(a) * 0.15, 0.1 + (i % 3) * 0.05, Math.sin(a) * 0.15, 0x5a3472, [1, 1, 2.6], [0, a + 1.57, 0]); if (!k.kasar) k.bulat(0.03, Math.cos(a) * 0.26, 0.1 + (i % 3) * 0.05, Math.sin(a) * 0.26, 0x6aa845); } },
  jagung: (k) => { for (let i = 0; i < 12; i++) { const lay = i > 6 ? 1 : 0, x = lay ? -0.2 + (i - 7) * 0.1 : -0.3 + i * 0.1; k.bulat(0.045, x, 0.05 + lay * 0.08, 0.05, 0xf0c63e, [1, 1, 2.6]); k.bulat(0.055, x, 0.045 + lay * 0.08, -0.08, 0x8fb457, [1, 0.9, 2]); } },
  jeruk: (k) => { k.tampah(0.4); k.gunung(0.3, 0.06, 0.06, [0xe8922c, 0xdba033, 0xc8b23c]); },
  mangga: (k) => { k.peti(); for (let i = 0; i < 15; i++) k.bulat(0.075, -0.22 + (i % 5) * 0.11, 0.2 + Math.floor(i / 10) * 0.08, -0.12 + (Math.floor(i / 5) % 2) * 0.2, [0x8fae3f, 0xd9b03a, 0x7a9a3a][i % 3], [0.85, 0.8, 1.2], [0, k.acak(0, 3), 0]); },
  apel: (k) => { k.peti(); k.kotak(0.58, 0.04, 0.38, 0, 0.16, 0, 0xe9d9ec); for (let i = 0; i < 18; i++) k.bulat(0.052, -0.23 + (i % 6) * 0.092, 0.24, -0.12 + Math.floor(i / 6) * 0.12, i % 4 ? 0xc93a30 : 0xd9a53c); },
  salak: (k) => { k.bakul(0.32, 0.28); k.gunung(0.23, 0.055, 0.25, [0x6b4028, 0x7d4e30, 0x573220], [0.9, 1.15, 0.9]); },
  semangka: (k) => { for (const [x, y, z] of [[-0.3, 0.15, 0], [0.02, 0.15, 0.06], [0.33, 0.15, -0.03], [-0.13, 0.38, 0.02], [0.18, 0.38, 0.02]]) k.bulat(0.17, x, y, z, (px, py, pz, c) => c.set(Math.sin(Math.atan2(py - y, px - x) * 7 + pz * 4) > 0.2 ? 0x2f6a34 : 0x5d9a48), [1, 0.92, 1.15]); },
  pepaya: (k) => { for (let i = 0; i < 5; i++) k.bulat(0.1, -0.3 + i * 0.15, 0.1, i % 2 ? 0.03 : -0.03, (_x, _y, z, c) => c.set(z > 0.02 ? 0xe59a3a : 0x7f9f45), [0.9, 0.85, 1.9]); },
  kelapa: (k) => { for (let i = 0; i < 10; i++) { const lay = i > 6 ? 1 : 0, a = i * 0.9; k.bulat(0.15, Math.cos(a) * (lay ? 0.16 : 0.32), 0.14 + lay * 0.23, Math.sin(a) * (lay ? 0.16 : 0.32), i % 3 ? 0x7d9f48 : 0x8a6a42, [1, 1.12, 1]); } },
  // satu tandan pisang yang digantung, asalnya di tali
  pisang: (k) => { k.batang([0, 0.3, 0], [0, -0.55, 0], 0.022, 0x7a8a3f); for (let t = 0; t < 5; t++) { const n = k.kasar ? 5 : 9; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + t * 0.4; k.bulat(0.026, Math.cos(a) * 0.09, -0.06 - t * 0.11, Math.sin(a) * 0.09, t < 4 ? 0xf0c93c : 0xb9c24a, [1, 3.1, 1], [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75]); } } },
  ikan: (k) => { k.kotak(0.86, 0.06, 0.52, 0, 0, 0, 0x6fa6c9); k.kotak(0.8, 0.03, 0.46, 0, 0.05, 0, 0xe4eef2); for (let i = 0; i < 9; i++) { const x = -0.34 + i * 0.085, z = i % 2 ? 0.02 : -0.02; k.bulat(0.045, x, 0.11, z, (_x, y, _z, c) => c.set(y > 0.115 ? 0x5e7f92 : 0xcfd9dc), [0.8, 0.7, 3.4]); k.r.tambah(new THREE.ConeGeometry(0.045, 0.09, 4), 0x55707f, [x, 0.11, z - 0.19], [1.57, 0, 0], [1, 1, 0.35]); } },
  udang: (k) => { k.tampah(0.34); for (let i = 0; i < (k.kasar ? 9 : 34); i++) { const a = k.acak(0, 6.28), d = 0.26 * Math.sqrt(k.acak()); k.bulat(k.kasar ? 0.05 : 0.022, Math.cos(a) * d, 0.08 + (0.26 - d) * 0.3, Math.sin(a) * d, i % 3 ? 0xe39a78 : 0xc97f62, [1, 0.9, 2.2], [0, a * 3, 0]); } },
  ayam: (k) => { k.kotak(0.84, 0.03, 0.5, 0, 0, 0, 0xdfe5e4); for (let i = 0; i < 6; i++) { const x = -0.28 + (i % 3) * 0.28, z = i < 3 ? -0.12 : 0.12; k.bulat(0.1, x, 0.11, z, 0xf0d3a4, [0.9, 0.8, 1.15]); if (!k.kasar) for (const s of [-1, 1]) k.bulat(0.035, x + s * 0.06, 0.1, z + 0.12, 0xe9c48f, [1, 1, 1.9]); } },
  tahu: (k) => { k.kotak(0.6, 0.05, 0.42, 0, 0, 0, KAYU); for (let i = 0; i < 24; i++) k.kotak(0.08, 0.055, 0.08, -0.23 + (i % 6) * 0.092, 0.05, -0.14 + Math.floor(i / 6) * 0.094, 0xf3e7c3); },
  tempe: (k) => { for (let i = 0; i < 9; i++) k.kotak(0.3, 0.05, 0.14, -0.18 + (i % 2) * 0.34, Math.floor(i / 4) * 0.055, -0.08 + (Math.floor(i / 2) % 2) * 0.18, i % 3 ? 0xe8dcc0 : 0x6d9a48, [0, k.acak(-0.06, 0.06), 0]); },
  telur: (k) => { k.peti(0.6, 0.42, 0.14); for (let i = 0; i < 24; i++) k.bulat(0.038, -0.23 + (i % 6) * 0.092, 0.15, -0.14 + Math.floor(i / 6) * 0.094, 0xdba67c, [1, 1.2, 1]); },
  beras: (k) => { for (const [x, w, isi] of [[-0.36, 0xe9e4d6, 0xf7f3e6], [0.36, 0xdfe3e8, 0xd9b98a]]) { k.tabung(0.27, 0.3, 0.52, x, 0, 0, w, 12); k.r.tambah(new THREE.TorusGeometry(0.29, 0.045, k.kasar ? 3 : 6, k.kasar ? 7 : 14), w, [x, 0.52, 0], [1.57, 0, 0]); k.bulat(0.27, x, 0.49, 0, isi, [1, 0.42, 1]); } },
  karung: (k) => { for (const [x, y, z, a] of [[-0.3, 0.13, 0, 0.1], [0.32, 0.13, 0.03, -0.1], [0, 0.36, 0, 0.05]]) k.bulat(0.36, x, y, z, y > 0.3 ? 0xe6dcc3 : 0xd9c9a0, [0.92, 0.38, 0.6], [0, a, 0]); },
  kerupuk: (k) => { for (const x of [-0.26, 0.26]) { k.kotak(0.42, 0.55, 0.36, x, 0, 0, x < 0 ? 0x3f7fb8 : 0xb8443a); for (const s of [-1, 1]) k.kotak(0.32, 0.36, 0.01, x, 0.1, s * 0.182, 0xf2dfae); k.kotak(0.01, 0.36, 0.26, x + 0.212, 0.1, 0, 0xf2dfae); k.kotak(0.01, 0.36, 0.26, x - 0.212, 0.1, 0, 0xf2dfae); k.kotak(0.44, 0.05, 0.38, x, 0.55, 0, 0xc9ced2); } },
  toples: (k) => { for (let i = 0; i < 8; i++) { const x = -0.3 + (i % 4) * 0.2, z = i < 4 ? -0.1 : 0.11; k.tabung(0.075, 0.075, 0.2, x, 0, z, [0xe8a53c, 0xd8583c, 0xf2e2b0, 0x8fc46a, 0xe58ab0][i % 5], 9); k.tabung(0.08, 0.08, 0.04, x, 0.2, z, i % 2 ? 0xd8322c : 0x3a74b8, 9); } },
  kue: (k) => { k.tampah(0.38); for (let i = 0; i < 19; i++) { const a = i * 2.4, d = 0.075 * Math.sqrt(i); k.kotak(0.075, 0.05, 0.075, Math.cos(a) * d, 0.07, Math.sin(a) * d, [0x7fb552, 0xf0b8c8, 0xf6f0e2, 0x8a5a35, 0xf0c44a][i % 5], [0, a, 0]); } },
  ember: (k) => { for (let i = 0; i < 4; i++) { const x = -0.36 + (i % 2) * 0.62, z = i < 2 ? -0.18 : 0.2; for (let t = 0; t < 3; t++) k.tabung(0.15, 0.2, 0.24, x, t * 0.11, z, [0xd8322c, 0x2f7fc0, 0x3fa66a, 0xf2b63c][(i + t) % 4], 12); } },
  baskom: (k) => { for (let i = 0; i < 6; i++) { const x = -0.3 + (i % 3) * 0.3, z = i < 3 ? 0 : 0.25; for (let t = 0; t < 4; t++) k.tabung(0.1, 0.15 - t * 0.004, 0.07, x, t * 0.045, z, [0xf08fb0, 0x5fb8d8, 0xf6d24a, 0x74c274, 0xe8653c][(i + t) % 5], 12); } },
  sapu: (k) => { for (let i = 0; i < 5; i++) { const x = -0.3 + i * 0.15; k.batang([x, 0.35, 0], [x + 0.04, 1.35, -0.28], 0.013, [0xd8322c, 0xc49a5c, 0x3a74b8][i % 3]); k.r.tambah(new THREE.CylinderGeometry(0.035, 0.12, 0.4, 7), i % 2 ? 0x6b4a2c : 0xb8924e, [x - 0.01, 0.2, 0.05], [-0.27, 0, 0], [1, 1, 0.45]); } },
  baju: (k) => { k.batang([-1.2, 0, 0], [1.2, 0, 0], 0.012, 0x8d9299); for (let i = 0; i < 9; i++) baju(k, -1.04 + i * 0.26, -0.07, (i % 2) * 0.05, PAKAIAN[(i * 3 + 1) % 10], k.acak(0.85, 1.08), 0.5 + k.acak(-0.2, 0.2)); },
  baju_depan: (k) => { for (let i = 0; i < 4; i++) baju(k, -0.87 + i * 0.58, -0.06, 0, PAKAIAN[(i * 7 + 2) % 10], 0.8); k.batang([-1.2, 0, 0], [1.2, 0, 0], 0.012, 0x8d9299); },
  kain: (k) => { for (let i = 0; i < 4; i++) for (let t = 0; t < 6; t++) k.kotak(0.27, 0.045, 0.36, -0.45 + i * 0.3, t * 0.046, k.acak(-0.015, 0.015), PAKAIAN[(i * 4 + t * 3) % 10], [0, k.acak(-0.05, 0.05), 0]); },
  sandal: (k) => { for (let i = 0; i < 14; i++) { const x = -0.42 + (i % 7) * 0.14, z = i < 7 ? -0.12 : 0.14, w = [0x3f8fd9, 0xe8534f, 0x58b368, 0xf2c23c, 0x33373c][i % 5]; for (const s of k.kasar ? [0] : [-0.03, 0.03]) { k.kotak(k.kasar ? 0.11 : 0.05, 0.02, 0.21, x + s, 0.02, z, i % 2 ? 0xf2efe6 : w); k.kotak(k.kasar ? 0.1 : 0.045, 0.018, 0.03, x + s, 0.045, z - 0.03, w); } } },
  mainan: (k) => { // mobil-mobilan, bola, kotak robot, gasing
    for (let i = 0; i < 3; i++) { const x = -0.42 + i * 0.2, w = [0xe8433f, 0x3f8fd9, 0xf2c23c][i]; k.kotak(0.1, 0.045, 0.22, x, 0.03, 0.12, w); k.kotak(0.08, 0.045, 0.1, x, 0.075, 0.1, 0x2c3e50); for (const s of [-1, 1]) for (const q of [-0.07, 0.07]) k.tabung(0.03, 0.03, 0.025, x + s * 0.055, 0.017, 0.12 + q, 0x1f2023, 8, [0, 0, 1.57]); }
    for (let i = 0; i < 4; i++) { k.kotak(0.15, 0.2, 0.09, -0.4 + i * 0.17, 0, -0.14, [0x7a5ab0, 0xe8893c, 0x4fa362, 0xd8483a][i]); k.kotak(0.1, 0.1, 0.005, -0.4 + i * 0.17, 0.06, -0.09, 0xf6f0dc); }
    for (let i = 0; i < 4; i++) k.bulat(0.08, 0.32 + (i % 2) * 0.17, 0.08 + (i > 2 ? 0.1 : 0), i < 2 ? 0.1 : -0.08, [0xe8433f, 0xf2c23c, 0x3fa66a, 0x3f8fd9][i]); },
  // mainan gantung: layangan, balon plastik, pistol air dalam plastik; asalnya di tali
  gantungan: (k) => { k.batang([-1.2, 0, 0], [1.2, 0, 0], 0.01, 0x6b6f75); for (let i = 0; i < 10; i++) { const x = -1.08 + i * 0.24, w = PAKAIAN[(i * 3) % 10], y = -0.16 - (i % 3) * 0.05; k.batang([x, 0, 0], [x, y, 0], 0.005, 0x8d9299, 3); if (i % 3 === 0) k.kotak(0.2, 0.2, 0.01, x, y - 0.24, 0, w, [0, 0, 0.785]); else if (i % 3 === 1) k.bulat(0.085, x, y - 0.08, 0, w); else { k.kotak(0.15, 0.22, 0.02, x, y - 0.22, 0, 0xe9eef0); k.kotak(0.1, 0.05, 0.03, x, y - 0.13, 0, w); } } },
  rak_mainan: (k) => { for (let t = 0; t < 4; t++) { k.kotak(2.4, 0.04, 0.42, 0, 0.35 + t * 0.52, 0, 0xb98a55); for (let i = 0; i < 9; i++) { const x = -1.06 + i * 0.265, w = PAKAIAN[(i * 3 + t * 7) % 10], y = 0.39 + t * 0.52; (i + t) % 3 === 1 ? k.bulat(0.11, x, y + 0.11, 0.02, w) : k.kotak(0.2, k.acak(0.2, 0.36), 0.18, x, y, 0, w); if ((i + t) % 3 !== 1 && !k.kasar) k.kotak(0.12, 0.1, 0.01, x, y + 0.06, 0.095, 0xf6f0dc); } } for (const s of [-1.2, 1.2]) k.kotak(0.05, 2.2, 0.42, s, 0, 0, 0x7d5836); },
  rak_warung: (k) => { for (let t = 0; t < 4; t++) { k.kotak(2.4, 0.04, 0.36, 0, 0.35 + t * 0.5, 0, 0x9a7146); for (let i = 0; i < 12; i++) { const x = -1.1 + i * 0.2, w = [0xd8322c, 0xf2c23c, 0x2f7fc0, 0x3fa66a, 0xf4efe6, 0xe8893c][(Math.floor(i / 2) + t * 5) % 6]; t % 2 ? k.tabung(0.05, 0.045, 0.24, x, 0.39 + t * 0.5, 0, w, 7) : k.kotak(0.15, 0.2, 0.12, x, 0.39 + t * 0.5, 0, w); } } for (const s of [-1.2, 1.2]) k.kotak(0.05, 2.1, 0.36, s, 0, 0, 0x6f4d2e); },
  anyaman: (k) => { for (const [x, z, R, h] of [[-0.4, 0, 0.24, 0.42], [0.05, 0.05, 0.3, 0.3], [0.5, -0.04, 0.2, 0.36]]) k.r.tambah(new THREE.CylinderGeometry(R, R * 0.7, h, k.kasar ? 6 : 12, 1, true), ANYAM, [x, h / 2, z]); for (let i = 0; i < 3; i++) k.tabung(0.3 - i * 0.03, 0.34 - i * 0.03, 0.04, 0.05, 0.3 + i * 0.045, 0.05, i % 2 ? ANYAM : ANYAM2, 12); k.r.tambah(new THREE.ConeGeometry(0.28, 0.2, k.kasar ? 6 : 14), 0xd0ac6a, [-0.4, 0.52, 0]); },
  keranjang: (k) => { k.bakul(0.34, 0.42); k.tabung(0.31, 0.31, 0.02, 0, 0.36, 0, 0x6a4a2a, 10); },
  tikar: (k) => { k.kotak(1.9, 0.016, 1.35, 0, 0, 0, 0xb5453a); k.kotak(1.74, 0.016, 1.19, 0, 0.004, 0, 0xcdb27a); for (let i = 0; i < 5; i++) k.kotak(0.05, 0.016, 1.19, -0.7 + i * 0.35, 0.006, 0, i % 2 ? 0x4f8f5a : 0xb5453a); },
  panci: (k) => { k.tabung(0.2, 0.22, 0.26, -0.25, 0, 0, 0xb4bac0, 12); k.tabung(0.23, 0.05, 0.05, -0.25, 0.26, 0, 0x9aa1a8, 12); k.tabung(0.12, 0.27, 0.12, 0.3, 0.12, 0, 0x3b3d42, 12); k.tabung(0.16, 0.16, 0.12, 0.3, 0, 0, 0x8a4a35, 10); },
  // tukang becak menunggu penumpang: kursi dan tudung di depan, sadel di belakang. Depan = +z
  becak: (k) => {
    const BIRU = 0x2f6fb0, MERAH = 0xd23f33, KUNING = 0xf2c23c, BESI = 0x34383d, roda = (x: number, z: number) => { k.r.tambah(new THREE.TorusGeometry(0.31, 0.024, k.kasar ? 3 : 6, k.kasar ? 10 : 20), 0x222327, [x, 0.335, z], [0, 1.57, 0]); if (!k.kasar) for (let i = 0; i < 6; i++) k.kotak(0.008, 0.6, 0.008, x, 0.035, z, 0xb4bac0, [(i * Math.PI) / 6, 0, 0]); k.tabung(0.035, 0.035, 0.09, x, 0.29, z, 0x8d9299, 6, [0, 0, 1.57]); };
    for (const s of [-1, 1]) { roda(s * 0.52, 0.42); k.r.tambah(new THREE.TorusGeometry(0.37, 0.035, 4, k.kasar ? 5 : 10, 2.6), s < 0 ? MERAH : MERAH, [s * 0.52, 0.335, 0.42], [0, 1.57, 0], [1, 1, 2.2]); }
    roda(0, -1.12);
    k.kotak(0.86, 0.34, 0.62, 0, 0.3, 0.34, BIRU); k.kotak(0.88, 0.05, 0.64, 0, 0.5, 0.34, KUNING); k.kotak(0.8, 0.1, 0.5, 0, 0.64, 0.36, 0x8a2f2a); k.kotak(0.82, 0.56, 0.08, 0, 0.66, 0.06, 0x8a2f2a, [-0.14, 0, 0]);
    k.kotak(0.8, 0.05, 0.4, 0, 0.22, 0.84, BIRU); for (const s of [-1, 1]) { k.kotak(0.05, 0.3, 0.6, s * 0.43, 0.64, 0.34, BIRU); k.batang([s * 0.43, 0.9, 0.05], [s * 0.43, 1.56, 0], 0.016, BESI); k.batang([s * 0.43, 0.9, 0.62], [s * 0.43, 1.5, 0.78], 0.016, BESI); }
    k.kotak(0.94, 0.03, 0.98, 0, 1.53, 0.38, (_x, _y, z, c) => c.set(Math.floor((z + 2) * 5) % 2 ? KUNING : BIRU), [0.06, 0, 0]); k.kotak(0.94, 0.5, 0.03, 0, 1.05, -0.02, BIRU, [-0.08, 0, 0]);
    k.batang([0, 0.36, 0], [0, 0.36, -1.12], 0.028, MERAH); k.batang([0, 0.36, -0.62], [0, 0.98, -0.72], 0.024, MERAH); k.batang([0, 0.9, -0.7], [0, 0.34, -1.12], 0.018, MERAH); k.batang([0, 0.9, -0.7], [0, 0.98, -0.04], 0.022, MERAH); k.batang([-0.4, 1.02, -0.12], [0.4, 1.02, -0.12], 0.018, 0xb4bac0);
    k.bulat(0.11, 0, 1.01, -0.75, 0x26262a, [0.9, 0.5, 1.35]); k.tabung(0.09, 0.09, 0.03, 0, 0.32, -0.62, 0x8d9299, 9, [0, 0, 1.57]); k.kotak(0.3, 0.025, 0.08, 0, 0.34, -0.62, 0x26262a);
  },
  payung: (k) => { k.kulit('besi'); k.batang([0, 0, 0], [0.05, 2.2, 0], 0.022, 0xe9e4d6); k.kulit('semen'); const n = 8, w = [0xd8483a, 0xf4efe6, 0x2f7fc0, 0xf4efe6]; for (let i = 0; i < n; i++) k.r.tambah(new THREE.ConeGeometry(1.25, 0.45, 1, 1, true, (i / n) * 6.283, 6.283 / n), w[i % 4], [0.05, 2.12, 0], [0.06, 0, 0]); k.tabung(0.2, 0.16, 0.1, 0, 0, 0, 0x9b978c, 8); },
  payung_hijau: (k) => { k.kulit('kayu'); k.batang([0, 0, 0], [-0.05, 2.1, 0], 0.022, 0xb99a55); k.kulit('semen'); const n = 8; for (let i = 0; i < n; i++) k.r.tambah(new THREE.ConeGeometry(1.2, 0.42, 1, 1, true, (i / n) * 6.283, 6.283 / n), i % 2 ? 0xf2c23c : 0x3f8f5a, [-0.05, 2.02, 0], [0, 0, 0.07]); k.tabung(0.2, 0.16, 0.1, 0, 0, 0, 0x9b978c, 8); },
  // gerobak es krim: badan putih biru, dua roda, tutup termos, dan payung belang
  gerobak_es: (k) => {
    k.kulit('cat'); k.kotak(1.5, 0.62, 0.72, 0, 0.42, 0, 0xf6f3ea); k.kotak(1.52, 0.16, 0.74, 0, 0.42, 0, 0x4aa3d8); k.kotak(1.58, 0.05, 0.8, 0, 1.04, 0, 0xe58aa8); k.kulit(null);
    for (const x of [-0.42, 0, 0.42]) { k.tabung(0.15, 0.15, 0.07, x, 1.08, 0, 0xc9ced2, 12); k.bulat(0.03, x, 1.17, 0, 0x33373c); }
    k.kulit('besi'); for (const s of [-1, 1]) { k.r.tambah(new THREE.TorusGeometry(0.3, 0.03, k.kasar ? 3 : 6, k.kasar ? 9 : 18), 0x26262a, [-0.1, 0.33, s * 0.43]); for (let i = 0; i < 4; i++) k.kotak(0.02, 0.58, 0.02, -0.1, 0.04, s * 0.43, 0xd8483a, [0, 0, (i * Math.PI) / 4]); k.batang([0.75, 0.9, s * 0.28], [1.18, 0.98, s * 0.28], 0.02, 0x8d9299); k.kotak(0.05, 0.44, 0.05, 0.62, 0, s * 0.28, 0x6f747b); }
    k.batang([1.18, 0.98, -0.28], [1.18, 0.98, 0.28], 0.022, 0x33373c); k.batang([-0.55, 1.05, 0], [-0.55, 2.35, 0], 0.022, 0xe9e4d6);
    k.kulit('semen'); const n = 8; for (let i = 0; i < n; i++) k.r.tambah(new THREE.ConeGeometry(1.15, 0.42, 1, 1, true, (i / n) * 6.283, 6.283 / n), i % 2 ? 0xfaf5ea : 0xe5678c, [-0.55, 2.3, 0]);
    k.kulit(null); k.r.tambah(new THREE.ConeGeometry(0.11, 0.3, 8), 0xd9a35c, [0.45, 1.27, 0], [Math.PI, 0, 0]); k.bulat(0.13, 0.45, 1.47, 0, 0xf6b8cc); k.bulat(0.1, 0.45, 1.61, 0, 0xfaf0dc);
  },
  // --- gerobak jajanan: sisi jualan = +z, penjualnya di belakang (-z). Letaknya di gerobak.ts ---
  // bakso: badan biru, etalase kaca berisi mi dan pentol, dandang besar di kanan, atap merah
  gerobak_bakso: (k) => {
    const BIRU = 0x2f6fb0, PUTIH = 0xf4efe2, MERAH = 0xc8382e, KACA = 0xcbd9d4, ALU = 0xc3c9cd;
    k.kulit('cat'); k.kotak(1.7, 0.5, 0.78, 0, 0.42, 0, BIRU); k.kotak(1.72, 0.09, 0.8, 0, 0.72, 0, PUTIH); k.kotak(1.72, 0.05, 0.8, 0, 0.46, 0, MERAH); k.kotak(1.8, 0.05, 0.88, 0, 0.92, 0, ALU);
    rodaGerobak(k, 0.35, 0.45, MERAH); k.kulit('besi'); for (const s of [-1, 1]) { k.kotak(0.06, 0.44, 0.06, -0.7, 0, s * 0.3, 0x33414f); k.batang([-0.85, 0.82, s * 0.3], [-1.25, 0.9, s * 0.3], 0.022, 0x8d9299); for (const q of [-1, 1]) k.batang([s * 0.8, 0.95, q * 0.36], [s * 0.8, 2.02, q * 0.36], 0.024, PUTIH); }
    k.batang([-1.25, 0.9, -0.3], [-1.25, 0.9, 0.3], 0.024, 0x33373c); k.kulit('cat'); k.kotak(2, 0.05, 1.1, 0, 2.02, 0, MERAH); k.kotak(1.7, 0.09, 0.8, 0, 2.07, 0, 0xa52c24);
    // etalase: rak bawah pentol, rak atas mi kuning, bihun, dan sawi
    k.kulit(null); for (const y of [0.97, 1.21, 1.46]) k.kotak(0.86, 0.02, 0.4, -0.33, y, 0.14, PUTIH); k.kulit('semen'); for (const x of [-0.75, 0.09]) k.kotak(0.03, 0.5, 0.4, x, 0.97, 0.14, KACA); k.kulit(null); // kacanya sudah buram
    for (let i = 0; i < 10; i++) k.bulat(0.045, -0.66 + (i % 5) * 0.16, 1.03, i < 5 ? 0.06 : 0.22, 0xa98a78); for (let i = 0; i < 4; i++) k.bulat(0.085, -0.62 + i * 0.19, 1.28, 0.16, [0xf0c84a, 0xf5efe0, 0x5f9a3c, 0xf0c84a][i], [1, 0.62, 1.1]);
    // dandang bersekat dengan pentol mengambang, lalu tumpukan mangkuk
    k.tabung(0.26, 0.28, 0.34, 0.45, 0.97, 0, ALU, 16); k.tabung(0.25, 0.25, 0.02, 0.45, 1.29, 0, 0xc99a5c, 16); for (let i = 0; i < 6; i++) k.bulat(0.05, 0.45 + Math.cos(i * 1.05) * 0.15, 1.31, Math.sin(i * 1.05) * 0.15, 0xb09383); k.batang([0.6, 1.3, -0.05], [0.74, 1.56, -0.16], 0.012, 0x8d9299);
    for (let i = 0; i < 4; i++) k.tabung(0.05, 0.095, 0.06, -0.45, 1.48 + i * 0.03, 0.12, i % 2 ? PUTIH : 0xf7f4ee, 12); k.tabung(0.096, 0.096, 0.012, -0.45, 1.615, 0.12, MERAH, 12);
    for (const [x, w] of [[-0.05, MERAH], [0.05, 0x3a241b], [-0.16, 0xe3a93a]] as const) { k.tabung(0.034, 0.034, 0.15, x, 1.48, 0.2, w, 8); k.tabung(0.03, 0.006, 0.06, x, 1.63, 0.2, 0xf4efe2, 8); }
  },
  // telur gulung: gerobak pendek kuning, wajan di atas kompor, telur di rak karton, dan payung merah kuning
  gerobak_telur: (k) => {
    const KUNING = 0xf0bd3c, MERAH = 0xd8412f, BESI = 0x3b3d42;
    k.kulit('cat'); k.kotak(1.25, 0.46, 0.66, 0, 0.38, 0, KUNING); k.kotak(1.27, 0.08, 0.68, 0, 0.38, 0, MERAH); k.kotak(1.34, 0.05, 0.74, 0, 0.84, 0, 0xb98a55); rodaGerobak(k, -0.28, 0.4, 0xf4efe2, 0.27);
    k.kulit('besi'); for (const s of [-1, 1]) { k.kotak(0.05, 0.4, 0.05, 0.5, 0, s * 0.26, 0x8a4a35); k.batang([-0.62, 0.76, s * 0.24], [-0.98, 0.84, s * 0.24], 0.02, 0x8d9299); } k.batang([-0.98, 0.84, -0.24], [-0.98, 0.84, 0.24], 0.022, BESI);
    // kompor, wajan berisi minyak, dan dua gulungan yang sedang digoreng
    k.kulit(null); k.kotak(0.42, 0.09, 0.42, -0.3, 0.89, -0.02, 0x9aa1a8); k.tabung(0.09, 0.25, 0.1, -0.3, 0.98, -0.02, BESI, 14); k.tabung(0.22, 0.22, 0.01, -0.3, 1.065, -0.02, 0xd9902f, 14); for (const z of [-0.09, 0.05]) { k.bulat(0.034, -0.3, 1.09, z, 0xf2c23c, [3, 1, 1]); k.batang([-0.2, 1.09, z], [0, 1.15, z], 0.006, 0xd9b780, 4); }
    // yang sudah matang berdiri di kaleng, sekarton telur, dan botol saus
    k.tabung(0.09, 0.1, 0.13, 0.12, 0.89, 0.18, MERAH, 12); for (let i = 0; i < 6; i++) { const x = 0.12 + Math.cos(i * 1.05) * 0.055, z = 0.18 + Math.sin(i * 1.05) * 0.055; k.batang([x, 1, z], [x * 1.12 - 0.012, 1.34, z], 0.006, 0xd9b780, 4); k.bulat(0.03, x * 1.12 - 0.012, 1.26, z, i % 2 ? 0xf2c23c : 0xe5a52f, [1, 2.7, 1]); }
    k.kotak(0.34, 0.03, 0.26, 0.43, 0.89, -0.14, 0x9b8f84); for (let i = 0; i < 12; i++) k.bulat(0.034, 0.31 + (i % 4) * 0.08, 0.945, -0.22 + Math.floor(i / 4) * 0.08, 0xd9a07a, [1, 1.25, 1]);
    for (const [x, w] of [[0.36, MERAH], [0.46, 0xe3862c]] as const) { k.tabung(0.034, 0.034, 0.16, x, 0.89, 0.2, w, 8); k.tabung(0.03, 0.006, 0.06, x, 1.05, 0.2, 0xf4efe2, 8); }
    k.kulit('besi'); k.batang([0.02, 0.86, -0.26], [0.02, 2.2, -0.26], 0.02, 0xe9e4d6); k.kulit('semen'); for (let i = 0; i < 8; i++) k.r.tambah(new THREE.ConeGeometry(1.02, 0.36, 1, 1, true, (i / 8) * 6.283, 6.283 / 8), i % 2 ? KUNING : MERAH, [0.02, 2.14, -0.26], [0.05, 0, 0]);
  },
  // gulali: kotak merah jambu kecil dengan tampah pemutar, dan rak tinggi penuh gulali warna-warni dalam plastik
  gerobak_gulali: (k) => {
    const JAMBU = 0xf08fb0, PUTIH = 0xfaf3ea, KAYU2 = 0xb07a48, W = [0xf5a3c0, 0xfaf0f2, 0xb9e0a8, 0xf5a3c0, 0xa9d4ee];
    k.kulit('cat'); k.kotak(1, 0.5, 0.58, 0, 0.32, 0, JAMBU); for (const x of [-0.375, -0.125, 0.125, 0.375]) k.kotak(0.12, 0.5, 0.6, x, 0.32, 0, PUTIH); k.kotak(1.08, 0.05, 0.66, 0, 0.82, 0, 0x58b3a4); rodaGerobak(k, 0.2, 0.36, 0x58b3a4, 0.24);
    k.kulit('kayu'); for (const s of [-1, 1]) k.kotak(0.05, 0.34, 0.05, -0.4, 0, s * 0.22, KAYU2); k.kulit(null);
    k.tabung(0.24, 0.3, 0.14, 0.18, 0.87, 0, 0xc3c9cd, 18); k.tabung(0.27, 0.27, 0.01, 0.18, 0.99, 0, 0xe9edf0, 18); k.tabung(0.05, 0.05, 0.1, 0.18, 0.96, 0, 0x8d9299, 10); k.bulat(0.12, 0.3, 1.04, 0.08, 0xf5a3c0, [1, 0.6, 1]);
    k.kulit('kayu'); for (const x of [-0.5, 0.5]) k.batang([x, 0.84, -0.24], [x, 2.16, -0.24], 0.022, KAYU2); k.batang([-0.56, 2.14, -0.24], [0.56, 2.14, -0.24], 0.018, KAYU2); k.batang([0.04, 2.14, -0.24], [0.04, 1.62, -0.24], 0.012, KAYU2); k.batang([0.04, 1.62, -0.24], [0.54, 1.62, -0.24], 0.018, KAYU2);
    k.kulit(null); for (let i = 0; i < 7; i++) { const atas = i < 5, x = atas ? -0.44 + i * 0.22 : 0.16 + (i - 5) * 0.23, y = atas ? 1.92 : 1.4; k.bulat(0.1, x, y, -0.2 + (i % 2) * 0.03, W[(i * 2) % 5], [0.95, 1.15, 0.9]); k.bulat(0.075, x + 0.03, y + 0.09, -0.18, W[(i * 2) % 5]); k.batang([x, y + 0.12, -0.22], [x, y + 0.22, -0.24], 0.012, 0xe9edf0, 4); }
    k.bulat(0.13, -0.32, 1.12, 0.05, W[2]); k.batang([-0.32, 0.87, 0.05], [-0.32, 1.05, 0.05], 0.009, 0xd9b780, 4);
  },
  // termos es lilin di boncengan sepeda, dengan payung kecil. Sepedanya prop biasa, melintang searah x
  termos_es: (k) => {
    const HIJAU2 = 0x2fa88f, PUTIH = 0xf6f3ea, L = [0xe8534f, 0x58b368, 0xf2c23c, 0xf08fb0, 0x7a5ab0];
    k.kulit('cat'); k.kotak(0.62, 0.42, 0.44, 0, 0, 0, HIJAU2); k.kotak(0.64, 0.05, 0.46, 0, 0.06, 0, PUTIH); k.kotak(0.68, 0.09, 0.5, 0, 0.42, 0, PUTIH); k.kotak(0.16, 0.03, 0.05, 0, 0.51, 0, 0x33373c);
    // contoh dagangan digantung di gagang payung
    k.kulit('semen'); k.batang([-0.24, 0.4, -0.14], [-0.24, 1.36, -0.14], 0.017, 0xe9e4d6); for (let i = 0; i < 8; i++) k.r.tambah(new THREE.ConeGeometry(0.78, 0.3, 1, 1, true, (i / 8) * 6.283, 6.283 / 8), i % 2 ? PUTIH : HIJAU2, [-0.24, 1.32, -0.14]);
    k.kulit(null); for (let i = 0; i < 5; i++) k.tabung(0.018, 0.018, 0.17, -0.14 + i * 0.075, 0.52, 0.12, L[i], 7, [0.25, 0, (i - 2) * 0.12]);
  },
  bangku_plastik: (k) => { k.tabung(0.15, 0.13, 0.36, 0, 0, 0, 0xd8412f, 10); k.tabung(0.15, 0.15, 0.03, 0, 0.35, 0, 0xe8604c, 10); },
};
export type Barang = keyof typeof BENTUK;

const mat = pasangKulitPolos(soft({ vertexColors: true, side: THREE.DoubleSide })), jadi = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>();
/** Dagangan tanpa kulit warnanya diredam sedikit dan dihangatkan, supaya tidak menyala sendiri di samping kayu dan tembok yang sudah tua. Sekali saat dibentuk. */
function redam(g: THREE.BufferGeometry) {
  const c = g.attributes.color; if (c.itemSize < 4) return g;
  for (let i = 0; i < c.count; i++) { if (c.getW(i) !== 1) continue; const r = c.getX(i), h = c.getY(i), b = c.getZ(i), t = 0.3 * r + 0.6 * h + 0.1 * b, k = 0.24; c.setXYZ(i, (r + (t - r) * k) * 0.95, (h + (t - h) * k) * 0.92, (b + (t - b) * k) * 0.85); }
  return g;
}
const GEROBAK = ['gerobak_es', 'gerobak_bakso', 'gerobak_telur', 'gerobak_gulali', 'termos_es'];
/** Barang besar yang perlu bayangan sendiri; sisanya sudah di bawah atap. */
const BERBAYANG = new Set(['becak', ...GEROBAK, 'kelapa', 'karung', 'keranjang', 'anyaman', 'ember', 'payung', 'payung_hijau']), LUAS = new Set(['becak', ...GEROBAK, 'payung', 'payung_hijau']);
/** Taruh satu barang di letak Builder saat ini. */
export function barang(b: Builder, nama: string, x: number, y: number, z: number, rot = 0, s = 1) {
  if (!jadi.has(nama)) jadi.set(nama, [false, true].map((kasar) => { const k = new Alat(kasar, nama.length * 31 + nama.charCodeAt(0)); BENTUK[nama](k); return redam(k.r.jadi()); }) as [THREE.BufferGeometry, THREE.BufferGeometry]);
  const [penuh, kasar] = jadi.get(nama)!, m = (b as unknown as { m: THREE.Matrix4 }).m.clone().multiply(new THREE.Matrix4().makeRotationY(rot).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z)), e = m.elements;
  daftar('barang', e[12], e[14], LUAS.has(nama) ? 22 : 13, [{ geo: penuh, mat, m }], [{ geo: kasar, mat, m }], { kecil: true, hilang: LUAS.has(nama) ? Infinity : 80, bayang: BERBAYANG.has(nama) ? [{ geo: kasar, mat, m }] : [] });
}
