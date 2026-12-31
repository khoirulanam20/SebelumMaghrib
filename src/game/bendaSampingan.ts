import * as THREE from 'three';
import { kantongJagung } from './kegiatan/benda';
import type { Rig } from '../actors/rig';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import { PANJANG_JORAN } from './mancing';
import { TINGGI_MEJA } from './sampingan';

// Benda untuk side quest yang ditemukan sendiri: joran Rizky, Si Mbah, kacamata dan bel Mbah Karso, dan perabot terasnya.
let bahan: THREE.Material | null = null; const BENTUK = new Map<string, THREE.BufferGeometry>();
const geo = (nama: string, buat: (r: Rakit) => void) => { let g = BENTUK.get(nama); if (!g) { const r = new Rakit(); buat(r); BENTUK.set(nama, (g = r.jadi())); } return g; };
/** Bentuknya dipakai bersama, jadi tidak ikut dibuang. */
const mesh = (nama: string, buat: (r: Rakit) => void) => { const m = new THREE.Mesh(geo(nama, buat), (bahan ??= soft({ vertexColors: true }))); m.castShadow = m.receiveShadow = true; return m; };

/** Joran bambu tanpa senar, pangkalnya di titik nol. Sama dengan joran Rizky di dermaga. */
export const joranRizky = () => mesh('joran', (r) => { r.tambah(new THREE.CylinderGeometry(0.005, 0.016, PANJANG_JORAN, 6), 0xb98f4a, [0, PANJANG_JORAN / 2, 0]); r.tambah(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), 0x3f7f5a, [0, 0.1, 0]); });
/** Si Mbah: ikan mas tua sebesar bantal. Kepalanya ke arah +z, titik nol di tengah badannya. */
export const SI_MBAH = { panjang: 0.82, mulut: 0.4 } as const;
export const ikanBesar = () => mesh('simbah', (r) => {
  const sisik = (x: number, y: number, z: number, c: THREE.Color) => { c.setHex(y < -0.07 ? 0xe9cf92 : y > 0.1 ? 0x6b5a2c : 0xb98a35); if (y >= -0.07 && Math.sin(z * 62 + Math.round(y * 26) * Math.PI) * Math.cos(y * 82) > 0.35) c.multiplyScalar(0.84); };
  r.tambah(new THREE.SphereGeometry(1, 30, 22), sisik, [0, 0, 0], [0, 0, 0], [0.105, 0.172, 0.34]); r.tambah(new THREE.SphereGeometry(1, 20, 14), 0x9a7430, [0, -0.012, 0.24], [0, 0, 0], [0.083, 0.115, 0.155]);
  r.tambah(new THREE.TorusGeometry(0.026, 0.011, 8, 14), 0xd9a878, [0, -0.03, 0.392]); for (const s of [-1, 1]) { r.bola(0.021, s * 0.068, 0.028, 0.31, 0xfaf3df, [0.5, 1, 1]); r.bola(0.013, s * 0.077, 0.028, 0.313, 0x241c1c, [0.5, 1, 1]); r.ruas([s * 0.022, -0.045, 0.385], [s * 0.062, -0.105, 0.4], 0.004, 0x8a6a34, 5); r.tambah(new THREE.SphereGeometry(1, 10, 8), 0xc96a2c, [s * 0.1, -0.1, 0.13], [0.5, 0, s * 0.9], [0.012, 0.075, 0.045]); }
  r.papan([[0.13, 0.15], [0.05, 0.25], [-0.14, 0.2], [-0.2, 0.1], [0, 0.13]], 0.014, 0xa95f28); r.papan([[-0.1, -0.13], [-0.17, -0.21], [-0.22, -0.09]], 0.014, 0xc96a2c); r.papan([[-0.27, 0.035], [-0.42, 0.17], [-0.385, 0], [-0.42, -0.16], [-0.27, -0.035]], 0.018, 0xa95f28);
});
/** Bayangan besar di bawah permukaan air, kepalanya ke arah +z. */
export function bayanganBesar() {
  const b = new THREE.Shape(); b.moveTo(0, 0.55); b.bezierCurveTo(0.2, 0.42, 0.2, 0.02, 0.04, -0.34); b.lineTo(0.17, -0.56); b.lineTo(0, -0.47); b.lineTo(-0.17, -0.56); b.lineTo(-0.04, -0.34); b.bezierCurveTo(-0.2, 0.02, -0.2, 0.42, 0, 0.55);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(b, 10).rotateX(Math.PI / 2).scale(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x1b3038, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; return m;
}
/** Lingkaran air yang melebar dan memudar. */
export const riakBesar = () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 2; return m; };
const V = new THREE.Vector3();
/** Si Mbah dijinjing di tangan kiri: digenggam di pangkal kepalanya, badannya menggantung. */
export function jinjing(m: THREE.Object3D, r: Rig, t: number, sisi: 'L' | 'R' = 'L') {
  r.genggam(sisi); r.telapakTangan(sisi, m.position); m.rotation.set(-Math.PI / 2 + Math.sin(t * 2.1) * 0.05, r.root.rotation.y + 0.2, Math.sin(t * 1.7) * 0.05, 'YXZ'); m.position.sub(V.set(0, 0, 0.31).applyQuaternion(m.quaternion));
}
/** Farel memeluk Si Mbah melintang di depan dada, seperti bantal. */
export function peluk(m: THREE.Object3D, r: Rig, t: number) {
  const u = r.root.scale.x, y = r.root.rotation.y; m.rotation.set(0, y + Math.PI / 2 - 0.12, 0.16 + Math.sin(t * 2.1) * 0.03, 'YXZ'); m.position.set(0, 0.64 * u, 0.3 * u).applyQuaternion(r.root.quaternion).add(r.root.position);
  for (const s of ['L', 'R'] as const) { r.genggam(s, 0.5); r.raih(s, W.set((s === 'L' ? 1 : -1) * 0.17, 0.56, 0.36).multiplyScalar(u).applyQuaternion(r.root.quaternion).add(r.root.position), 1); }
}
/** Ditaruh melintang di boncengan sepeda. */
export function dibonceng(m: THREE.Object3D, sepeda: THREE.Object3D) { sepeda.updateWorldMatrix(true, false); m.position.set(0, 0.63, -0.5).applyMatrix4(sepeda.matrixWorld); sepeda.getWorldQuaternion(m.quaternion).multiply(MELINTANG); }
const W = new THREE.Vector3(), MELINTANG = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2, 'YXZ'));

/** Joran digenggam seperti tongkat, `naik` meter di atas pangkalnya. `miring` memisahkan yang kedua dari yang pertama. */
export function tongkat(m: THREE.Object3D, r: Rig, sisi: 'L' | 'R', naik = 0.55, miring = 0) {
  r.genggam(sisi); r.telapakTangan(sisi, m.position); m.rotation.set(0.05 + miring * 0.5, r.root.rotation.y, (sisi === 'L' ? -1 : 1) * (0.06 + miring), 'YXZ'); m.position.sub(V.set(0, naik, 0).applyQuaternion(m.quaternion));
}
/** Farel membawa satu joran di tangan kanan, tegak di depan bahunya. */
export function pikulFarel(m: THREE.Object3D, k: Rig & { lengan(n: 'L' | 'R', x: number, z: number, siku: number, dalam?: number): void }, yaw: number) { k.lengan('R', -0.35, 0.05, -1.3, 0.1); k.genggam('R'); k.telapakTangan('R', m.position); m.rotation.set(0.16, yaw, 0, 'YXZ'); }

/** Kacamata baca: titik nol di antara kedua lensanya, menghadap +z, gagangnya ke belakang. */
export const kacamata = () => mesh('kacamata', (r) => {
  for (const s of [-1, 1]) { r.tambah(new THREE.TorusGeometry(0.034, 0.0055, 8, 22), 0x3b2a24, [s * 0.043, 0, 0]); r.tambah(new THREE.CircleGeometry(0.032, 20), 0xcfe6ee, [s * 0.043, 0, -0.002]); r.tambah(new THREE.CircleGeometry(0.032, 20), 0xcfe6ee, [s * 0.043, 0, -0.003], [0, Math.PI, 0]); r.ruas([s * 0.077, 0.006, 0], [s * 0.098, 0.004, -0.13], 0.0042, 0x3b2a24, 5); }
  r.ruas([-0.011, 0.008, 0], [0.011, 0.008, 0], 0.0045, 0x3b2a24, 6);
});
const bel = (r: Rakit) => { // kubah kuningan, tuas di samping, dan jepitan setangnya
  r.tambah(new THREE.SphereGeometry(0.036, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), (x, y, z, c) => { c.setHex(y > 0.03 ? 0xf0d489 : 0xc9983a); }, [0, 0.012, 0], [0, 0, 0], [1, 0.8, 1]); r.tambah(new THREE.CylinderGeometry(0.0375, 0.0375, 0.006, 20), 0x9a6f26, [0, 0.01, 0]); r.bola(0.007, 0, 0.043, 0, 0x9a6f26);
  r.tambah(new THREE.CylinderGeometry(0.029, 0.026, 0.014, 16), 0x5a4a3a, [0, 0.002, 0]); r.ruas([0.02, 0.002, 0.012], [0.052, 0.004, 0.03], 0.0035, 0x8d6a2e, 6); r.bola(0.007, 0.054, 0.004, 0.031, 0x3b2a24); r.tambah(new THREE.TorusGeometry(0.015, 0.005, 7, 14), 0x6b5a48, [0, -0.018, 0], [0, Math.PI / 2, 0]);
};
export const belSetang = () => mesh('bel', bel);
/** Barang di tangan selama cutscene (sutradara.ts). Geometrinya dibuang sesudahnya, jadi disalin. */
const salin = (m: THREE.Mesh) => { m.geometry = m.geometry.clone(); return m; };
export const BENDA_SAMPINGAN = { belKuno: () => salin(belSetang()), kantongJagung };

// ---------- teras Mbah Karso, koordinat rumahnya, tinggi dari lantai teras ----------
const KAYU = 0x8a5a34, KAYU_TUA = 0x6b4326;
export const mejaKarso = () => mesh('mejaKarso', (r) => {
  const T = TINGGI_MEJA, x0 = 1.4, z0 = 2.55; r.kotak(1.1, 0.035, 0.5, x0, T - 0.018, z0, KAYU); for (const x of [-0.5, 0.5]) for (const z of [-0.2, 0.2]) r.kotak(0.05, T - 0.035, 0.05, x0 + x, (T - 0.035) / 2, z0 + z, KAYU_TUA);
  r.kotak(1, 0.09, 0.02, x0, T - 0.08, z0 - 0.21, KAYU_TUA); r.kotak(1, 0.09, 0.02, x0, T - 0.08, z0 + 0.21, KAYU_TUA); r.kotak(0.02, 0.09, 0.42, x0 - 0.5, T - 0.08, z0, KAYU_TUA); r.kotak(0.3, 0.012, 0.36, x0 + 0.36, T - 0.128, z0, KAYU_TUA);
  // koran terlipat
  r.kotak(0.26, 0.008, 0.34, 0.99, T + 0.004, z0, 0xece7da, [0, 0.12, 0]); r.kotak(0.25, 0.006, 0.17, 0.985, T + 0.011, z0 + 0.075, 0xf5f1e6, [0, 0.12, 0]); r.kotak(0.18, 0.001, 0.025, 0.985, T + 0.0148, z0 + 0.02, 0x4a4a50, [0, 0.12, 0]); for (let i = 0; i < 4; i++) r.kotak(0.2, 0.001, 0.007, 0.99, T + 0.0148, z0 + 0.055 + i * 0.022, 0xa7a49c, [0, 0.12, 0]);
  // papan catur
  const c = 0.036, px = 1.42; r.kotak(c * 8 + 0.03, 0.016, c * 8 + 0.03, px, T + 0.008, z0, KAYU_TUA); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) r.kotak(c, 0.003, c, px + (i - 3.5) * c, T + 0.0165, z0 + (j - 3.5) * c, 0xe9cf9c);
  const buah = (i: number, j: number, h: number, w: number) => { const x = px + (i - 3.5) * c, z = z0 + (j - 3.5) * c; r.tambah(new THREE.CylinderGeometry(0.006, 0.0125, h, 10), w, [x, T + 0.017 + h / 2, z]); r.bola(0.009, x, T + 0.02 + h, z, w); };
  for (let i = 0; i < 8; i++) { if (i !== 3) buah(i, 1, 0.024, 0x3a2620); if (i !== 4) buah(i, 6, 0.024, 0xf3e4c4); buah(i, 0, i === 3 || i === 4 ? 0.05 : 0.036, 0x3a2620); if (i !== 6) buah(i, 7, i === 3 || i === 4 ? 0.05 : 0.036, 0xf3e4c4); } buah(3, 3, 0.024, 0x3a2620); buah(4, 4, 0.024, 0xf3e4c4); buah(5, 5, 0.036, 0xf3e4c4);
  // cangkir kopi di atas tatakan
  r.tambah(new THREE.CylinderGeometry(0.062, 0.042, 0.01, 20), 0xf4efe4, [1.8, T + 0.005, z0]); r.tambah(new THREE.CylinderGeometry(0.04, 0.029, 0.058, 20), 0xf4efe4, [1.8, T + 0.039, z0]); r.tambah(new THREE.CylinderGeometry(0.035, 0.035, 0.002, 18), 0x3a2218, [1.8, T + 0.0685, z0]); r.tambah(new THREE.TorusGeometry(0.018, 0.005, 6, 14), 0xf4efe4, [1.845, T + 0.04, z0]); r.tambah(new THREE.TorusGeometry(0.04, 0.0025, 5, 22), 0x4a86b8, [1.8, T + 0.066, z0], [Math.PI / 2, 0, 0]);
});
/** Laci di sisi kanan meja, digeser ke +x saat dibuka. */
export const laciKarso = () => mesh('laciKarso', (r) => { r.kotak(0.28, 0.01, 0.3, -0.14, -0.035, 0, KAYU); for (const z of [-0.15, 0.15]) r.kotak(0.28, 0.07, 0.012, -0.14, 0, z, KAYU); r.kotak(0.02, 0.09, 0.36, 0, 0, 0, KAYU); r.bola(0.014, 0.02, 0, 0, 0xc9983a); });
/** Kursi goyang rotan. Titik nol di lantai, di bawah dudukannya. */
export const kursiKarso = () => mesh('kursiKarso', (r) => {
  const y = 0.42, R = 0xb8854a; for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const a = -0.52 + i * 0.13, b = a + 0.13, L = 0.95; r.ruas([s * 0.25, L - Math.cos(a) * (L - 0.018), Math.sin(a) * L], [s * 0.25, L - Math.cos(b) * (L - 0.018), Math.sin(b) * L], 0.017, KAYU_TUA, 6); }
    r.ruas([s * 0.25, 0.05, 0.2], [s * 0.25, y + 0.2, 0.2], 0.017, KAYU, 6); r.ruas([s * 0.25, 0.05, -0.2], [s * 0.25, y, -0.22], 0.017, KAYU, 6); r.ruas([s * 0.25, y, -0.22], [s * 0.24, 1.12, -0.42], 0.019, KAYU, 6); r.ruas([s * 0.25, y + 0.21, 0.24], [s * 0.25, y + 0.23, -0.27], 0.019, KAYU, 6);
  }
  r.kotak(0.5, 0.035, 0.46, 0, y - 0.018, 0, R); r.ruas([-0.25, y - 0.02, 0.23], [0.25, y - 0.02, 0.23], 0.018, KAYU, 6); r.ruas([-0.24, 1.12, -0.42], [0.24, 1.12, -0.42], 0.019, KAYU, 6); for (let i = 0; i < 7; i++) r.ruas([-0.18 + i * 0.06, y, -0.225], [-0.18 + i * 0.06, 1.11, -0.418], 0.008, R, 5); for (let i = 1; i < 4; i++) r.ruas([-0.24, y + i * 0.17, -0.225 - i * 0.047], [0.24, y + i * 0.17, -0.225 - i * 0.047], 0.009, R, 5);
});
