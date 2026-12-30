import * as THREE from 'three';
import { Rakit } from '../core/rakit';

// Bagian dalam puskesmas pembantu, dirakit dari bentuk sederhana. Koordinat bangunan: u ke kanan, v ke depan, lantai di y = LANTAI.
/** Batas ruangnya: setengah lebar, dinding belakang, dinding depan, lantai, dan langit-langit. */
export const UKURAN = { X: 3.2, B: -2.8, D: 1.25, lantai: 0.25, atas: 3.2 };
/** Ranjang periksa: tengahnya, ukurannya, dan tinggi kasurnya dari lantai. */
export const RANJANG = { u: -1.45, v: -2.38, w: 1.95, d: 0.78, atas: 0.56 };
const { X, B, D, lantai: L, atas: A } = UKURAN, HIJAU = 0x4aa67c, PUTIH = 0xf6f5ec, KAYU = 0xb98a55, BESI = 0xd4dadd, SEPREI = 0xf2f6f7, GELAP = 0x7a5836;

type Sisi = 'inti' | 'utara' | 'selatan' | 'barat' | 'timur' | 'langit';
/** Struktur dan perabot satu sisi ruangan. */
export function rakitPuskesmas(sisi: Sisi, isi: boolean): THREE.BufferGeometry | null {
  const r = new Rakit(), k = (w: number, h: number, d: number, u: number, y: number, v: number, warna: number, rot: [number, number, number] = [0, 0, 0]) => r.kotak(w, h, d, u, L + y + h / 2, v, warna, rot);
  const tabung = (a: number, b: number, h: number, u: number, y: number, v: number, warna: number, seg = 14) => r.tambah(new THREE.CylinderGeometry(a, b, h, seg), warna, [u, L + y + h / 2, v]);
  const H = A - L;
  if (!isi) {
    if (sisi === 'inti') { // ubin kotak-kotak
      const n = 13, m = 8, a = (2 * X) / n, b = (D - B) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k(a, 0.02, b, -X + a * (i + 0.5), -0.02, B + b * (j + 0.5), (i + j) % 2 ? 0xe9e6da : 0xcfe0d4);
    } else if (sisi === 'langit') k(2 * X, 0.04, D - B, 0, H, (B + D) / 2, 0xf4f1e6);
    else if (sisi === 'utara' || sisi === 'selatan') {
      const v = sisi === 'utara' ? B - 0.04 : D + 0.04, ke = sisi === 'utara' ? 1 : -1; k(2 * X, 1, 0.08, 0, 0, v, HIJAU); k(2 * X, H - 1, 0.08, 0, 1, v, PUTIH); k(2 * X, 0.05, 0.02, 0, 0.98, v + ke * 0.05, 0x3b8a66); k(2 * X, 0.09, 0.02, 0, 0, v + ke * 0.05, 0x3b8a66);
      if (ke < 0) { k(1.12, 2.16, 0.03, 0, 0, D - 0.015, 0xe8dcc0); k(0.98, 2.08, 0.03, 0, 0, D - 0.035, 0xdfe9df); k(0.05, 0.13, 0.05, -0.38, 1, D - 0.06, 0xc9a24c); for (const u of [-2.05, 2.05]) { k(1.5, 1.1, 0.03, u, 1.05, D - 0.015, 0xe8dcc0); k(1.36, 0.96, 0.03, u, 1.12, D - 0.03, 0xbfe3ee); k(0.05, 0.96, 0.03, u, 1.12, D - 0.045, 0xe8dcc0); } }
    } else {
      const u = (sisi === 'barat' ? -1 : 1) * (X + 0.04), ke = sisi === 'barat' ? 1 : -1, v = (B + D) / 2, d = D - B; k(0.08, 1, d, u, 0, v, HIJAU); k(0.08, H - 1, d, u, 1, v, PUTIH); k(0.02, 0.05, d, u + ke * 0.05, 0.98, v, 0x3b8a66); k(0.02, 0.09, d, u + ke * 0.05, 0, v, 0x3b8a66);
      k(0.03, 1.1, 1.3, u + ke * 0.055, 1.2, -0.4, 0xe8dcc0); k(0.03, 0.96, 1.16, u + ke * 0.07, 1.27, -0.4, 0xbfe3ee); k(0.03, 0.96, 0.05, u + ke * 0.085, 1.27, -0.4, 0xe8dcc0); k(0.03, 0.05, 1.16, u + ke * 0.085, 1.72, -0.4, 0xe8dcc0);
    }
    return r.jadi();
  }
  if (sisi === 'utara') {
    // ranjang besi, kasur, seprei, bantal, dan tangga kecil
    const { u, v, w, d, atas } = RANJANG; for (const a of [-1, 1]) for (const b of [-1, 1]) tabung(0.022, 0.022, atas - 0.1, u + a * (w / 2 - 0.05), 0, v + b * (d / 2 - 0.05), BESI, 8);
    k(w, 0.04, d, u, atas - 0.14, v, BESI); r.tambah(new THREE.CapsuleGeometry(0.055, w - 0.12, 4, 10).rotateZ(Math.PI / 2).scale(1, 1, d / 0.115), SEPREI, [u, L + atas - 0.055, v]); k(0.62, 0.012, d + 0.03, u + 0.55, atas - 0.004, v, 0x9fd3bd); k(0.62, 0.16, 0.012, u + 0.55, atas - 0.16, v + d / 2 + 0.012, 0x9fd3bd);
    r.bola(0.2, u - w / 2 + 0.24, L + atas + 0.05, v, 0xfdfdf8, [0.85, 0.34, 1.45]);
    // lemari obat berkaca, penuh botol
    k(1.05, 1.75, 0.34, 0.55, 0, B + 0.18, 0xdfe7e2); k(0.95, 0.96, 0.02, 0.55, 0.72, B + 0.355, 0xb9d9d6); k(0.95, 0.6, 0.02, 0.55, 0.06, B + 0.355, 0xcfdcd4);
    for (let y = 0; y < 3; y++) { k(0.95, 0.02, 0.05, 0.55, 0.74 + y * 0.31, B + 0.37, BESI); for (let i = 0; i < 7; i++) { const t = 0.1 + ((i * 7 + y * 3) % 5) * 0.022; tabung(0.034, 0.034, t, 0.18 + i * 0.122, 0.76 + y * 0.31, B + 0.385, [0x9a5a2c, 0xf4f1e6, 0x4f8fc0, 0xd86a4a, 0x7fb069][(i + y * 2) % 5], 9); tabung(0.02, 0.02, 0.03, 0.18 + i * 0.122, 0.76 + y * 0.31 + t, B + 0.385, 0xf4f1e6, 8); } }
    k(0.3, 0.08, 0.02, 0.55, 1.6, B + 0.36, HIJAU);
    // papan tes mata: hurufnya makin kecil
    k(0.46, 0.86, 0.02, 1.55, 1.25, B + 0.015, 0xfdfcf5); for (let b = 0; b < 5; b++) for (let i = 0; i <= b; i++) { const s = 0.1 - b * 0.017; k(s, s, 0.01, 1.55 + (i - b / 2) * s * 1.55, 1.93 - b * 0.135 - s / 2, B + 0.03, 0x33333a); if (b < 4) k(s * 0.45, s * 0.2, 0.012, 1.55 + (i - b / 2) * s * 1.55 + s * 0.15, 1.93 - b * 0.135, B + 0.031, 0xfdfcf5); }
    // jam dinding
    r.tambah(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 24).rotateX(Math.PI / 2), 0x2f6b56, [-0.35, L + 2.3, B + 0.02]); r.tambah(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 24).rotateX(Math.PI / 2), 0xfdfcf5, [-0.35, L + 2.3, B + 0.02]); k(0.012, 0.1, 0.01, -0.35, 2.3, B + 0.05, 0x33333a); k(0.08, 0.014, 0.01, -0.315, 2.29, B + 0.05, 0x33333a);
  } else if (sisi === 'timur') {
    // meja Bu Bidan: buku catatan, stetoskop, dan stoples permen
    k(0.62, 0.05, 1.15, 2.78, 0.68, -1.7, KAYU); for (const a of [-1, 1]) for (const b of [-1, 1]) k(0.05, 0.68, 0.05, 2.78 + a * 0.26, 0, -1.7 + b * 0.52, GELAP); k(0.5, 0.3, 0.4, 2.78, 0.38, -2.02, 0xa87a48);
    k(0.24, 0.025, 0.34, 2.72, 0.73, -1.6, 0x35608f); k(0.21, 0.012, 0.31, 2.72, 0.755, -1.6, 0xfbf7ea); tabung(0.065, 0.06, 0.13, 2.86, 0.73, -2.08, 0xe9f2f0); for (let i = 0; i < 6; i++) r.bola(0.022, 2.86 + Math.cos(i * 1.9) * 0.035, L + 0.88 + (i % 2) * 0.012, -2.08 + Math.sin(i * 1.9) * 0.035, [0xe5678c, 0xf0b93a, 0x5fae74][i % 3]);
    r.tambah(new THREE.TorusGeometry(0.075, 0.009, 6, 18, 4.6).rotateX(Math.PI / 2), 0x3a3e44, [2.9, L + 0.742, -1.3]); tabung(0.022, 0.022, 0.014, 2.84, 0.73, -1.22, BESI);
    // timbangan badan dan pengukur tinggi
    k(0.36, 0.08, 0.42, 2.9, 0, 0.55, 0x4f7fa0); k(0.3, 0.02, 0.34, 2.9, 0.08, 0.55, 0x33383d); k(0.05, 1.6, 0.05, 3.08, 0, 0.55, BESI); r.tambah(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 20).rotateZ(Math.PI / 2), 0xfdfcf5, [3.03, L + 1.15, 0.55]);
  } else if (sisi === 'barat') {
    // tirai hijau di rel, dan tiang infus
    tabung(0.012, 0.012, 1.5, -2.55, 0.02, -1.62, BESI, 7); for (let i = 0; i < 9; i++) r.tambah(new THREE.CylinderGeometry(0.05, 0.062, 1.6, 8), i % 2 ? 0x8fcbb0 : 0x7dbda0, [-3.08 + (i % 2) * 0.03, L + 1.15, -1.85 + i * 0.078]);
    r.ruas([-3.08, L + 1.98, -2.75], [-3.08, L + 1.98, -0.9], 0.012, BESI); k(0.16, 0.02, 0.02, -2.55, 1.5, -1.62, BESI); r.bola(0.055, -2.49, L + 1.38, -1.62, 0xd9eef2, [0.8, 1.5, 0.5]); for (const a of [0, 2.1, 4.2]) r.ruas([-2.55, L + 0.06, -1.62], [-2.55 + Math.cos(a) * 0.2, L + 0.02, -1.62 + Math.sin(a) * 0.2], 0.01, BESI, 6);
  } else if (sisi === 'selatan') {
    // bangku tunggu
    for (const u of [-1.9]) { k(1.5, 0.05, 0.36, u, 0.4, D - 0.24, KAYU); for (const a of [-1, 1]) k(0.06, 0.4, 0.3, u + a * 0.62, 0, D - 0.24, GELAP); }
  } else return null;
  return r.jadi();
}
