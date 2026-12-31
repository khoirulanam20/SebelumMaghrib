import * as THREE from 'three';
import { Builder, rng, toon } from './builder';
import * as L from './layout';
import { rumpun } from './tumbuhan';

// Dua tempat main anak-anak: benteng kayu di belakang rumah Mbah, dan markas geng di kebun bambu dekat pintu air.
const PAPAN = [0xa9805a, 0x8f6a47, 0xb98f63, 0x7d5b3d, 0x9a744f];

/** Papan bekas berjajar tegak, tingginya tidak rata. */
function dinding(b: Builder, r: () => number, dari: number, sampai: number, z: number, tinggi: number, bolong?: [number, number]) {
  for (let x = dari; x < sampai - 0.05; ) {
    const w = 0.2 + r() * 0.1, m = x + w / 2; x += w + 0.012;
    if (bolong && m > bolong[0] && m < bolong[1]) continue;
    b.box(w, tinggi + r() * 0.16 - 0.05, 0.035, m, 0.02, z + (r() - 0.5) * 0.02, PAPAN[Math.floor(r() * 5)], [0, 0, (r() - 0.5) * 0.035]);
  }
}
/** Huruf "R" dari goresan pisau, menghadap +z. */
function ukiranR(b: Builder, x: number, y: number, z: number, h: number) {
  const g = (w: number, t: number, dx: number, dy: number, rot = 0) => b.box(w, t, 0.012, x + dx * h, y + dy * h, z, 0xf0d9ae, [0, 0, rot]);
  g(0.045, h, -0.24, 0); g(0.44 * h, 0.045, 0, 0.94); g(0.44 * h, 0.045, 0, 0.46); g(0.045, h * 0.42, 0.24, 0.52); g(0.045, h * 0.56, 0.06, -0.04, 0.62);
}

export function benteng(b: Builder) {
  const t = L.TEMPAT.benteng, r = rng(77);
  b.at(t.x, 0, t.z, t.rot, () => {
    for (const x of [-1.45, 1.45]) for (const z of [-1.1, 1.1]) b.cyl(0.06, 0.05, z > 0 ? 2.15 : 1.85, x, 0, z, 0x6f523a, 7);
    b.box(2.9, 0.08, 2.2, 0, 0.02, 0, 0x8a6844);
    dinding(b, r, -1.45, 1.45, -1.12, 1.35);
    dinding(b, r, -1.45, 1.45, 1.12, 1.05, [-0.42, 0.52]); // pintu di depan
    for (const s of [-1, 1]) b.at(s * 1.47, 0, 0, Math.PI / 2, () => dinding(b, r, -1.1, 1.1, 0, 1.1));
    // palang, atap seng karatan ditindih ban dan batu
    for (const z of [-1.16, 1.16]) b.box(3, 0.07, 0.05, 0, 0.78, z * 0.97, 0x6f523a);
    for (let i = 0; i < 6; i++) b.box(0.56, 0.03, 2.75, -1.42 + i * 0.57, 2 + (i % 2) * 0.02, 0, [0x9aa0a0, 0xa7694a, 0x8d9596, 0xb07a55, 0x9aa0a0, 0x8f5d44][i], [0.12, 0, 0]);
    b.cyl(0.3, 0.3, 0.16, -0.7, 2.13, -0.3, 0x2f2f33, 12); b.blob(0.13, 0.8, 2.22, 0.2, 0x8d8a84, 0.7);
    // bendera sarung di tiang bambu, dan papan nama
    b.cyl(0.03, 0.025, 3.4, 1.6, 0, 1.2, 0xc9a84e, 6); b.box(0.02, 0.5, 0.82, 1.6, 2.8, 0.78, 0xb5402f); b.box(0.024, 0.12, 0.82, 1.6, 2.99, 0.78, 0xf1e3c2);
    b.at(0.98, 0, 1.15, 0, () => b.sign('ANAK KECIL BOLEH', 0.84, 0.2, 0, 1.02, 0.03, '#b98f63', '#4a2f1c'));
    // tiang ukiran: "R" untuk Rangga. Rizky mengira itu kebetulan
    b.box(0.46, 1.35, 0.05, -0.98, 0.02, 1.19, 0x6f4f34); ukiranR(b, -0.98, 0.72, 1.222, 0.34);
    // isinya: peti, tikar, kaleng, gulungan komik
    b.box(0.55, 0.36, 0.4, -0.95, 0.1, -0.75, 0xb98f63); b.box(1.2, 0.02, 0.9, 0.5, 0.1, -0.35, 0xd8b45c); b.cyl(0.09, 0.09, 0.2, -0.95, 0.46, -0.75, 0xc8402f, 10); b.box(0.2, 0.05, 0.28, 0.4, 0.12, -0.4, 0x3a74b8, [0, 0.4, 0]);
    b.collide(2.9, 0.12, 0, -1.12, 1.5); for (const s of [-1, 1]) b.collide(0.12, 2.2, s * 1.47, 0, 1.3); b.collide(1.02, 0.12, -0.95, 1.12, 1.3); b.collide(0.94, 0.12, 0.99, 1.12, 1.3); b.collide(3.4, 2.8, 0, 0, 2.3, 1.9);
  });
  // lingkaran kelereng di tanah depan benteng
  const k = L.PLACES.kelereng; b.at(k.x, 0, k.z, 0, () => {
    b.cyl(1.75, 1.75, 0.02, 0, 0.004, 0, 0xb8946a, 32);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; b.box(0.2, 0.012, 0.03, Math.cos(a) * L.LINGKARAN, 0.02, Math.sin(a) * L.LINGKARAN, 0xefe0bd, [0, -a + Math.PI / 2, 0]); }
  });
}

/** Gubuk tua di kebun bambu: tiang kayu miring, dinding tambal sulam, atap satu sisi yang bolong dan ditutup terpal. Lantainya setinggi 0,62 m. */
function gubuk(b: Builder, r: () => number) {
  const KAYU = 0x5f4632, TUA = 0x4d3a2b, SENG = [0x8f5d44, 0xa7694a, 0x7f8684, 0x9c5a3c, 0x8a8f8b, 0x74452f], miring = -0.21;
  // tiang kayu bekas, tidak ada yang benar-benar tegak
  for (const [x, z, h, a] of [[-1.55, 1.2, 2.5, 0.03], [1.55, 1.2, 2.42, -0.05], [-1.55, -1.2, 2.02, -0.03], [1.55, -1.2, 1.98, 0.04]]) { b.box(0.13, h, 0.13, x, 0, z, KAYU, [0, 0, a]); b.box(0.34, 0.14, 0.34, x, 0, z, 0x8b8880, [0, x + z, 0]); }
  for (const z of [-1.2, 1.2]) b.box(3.3, 0.1, 0.12, 0, 0.44, z, TUA); for (const x of [-1.55, 1.55]) b.box(0.1, 0.1, 2.5, x, 0.44, 0, TUA);
  // lantai papan, satu lepas dan satu diganti
  for (let i = 0; i < 11; i++) b.box(3.2, 0.05, 0.205, i === 9 ? 0.16 : 0, 0.56 + (i % 3) * 0.004, -1.12 + i * 0.224, i === 4 ? 0xb98f63 : PAPAN[Math.floor(r() * 5)], [0, (r() - 0.5) * 0.012, 0]);
  // dinding belakang dan kiri dari papan bekas, ditambal seng dan tripleks
  b.at(0, 0.58, 0, 0, () => { dinding(b, r, -1.5, 1.5, -1.2, 1.32, [0.55, 0.8]); b.at(-1.55, 0, 0, Math.PI / 2, () => dinding(b, r, -0.35, 1.12, 0, 0.98)); });
  b.box(0.8, 0.62, 0.02, -0.7, 0.98, -1.15, 0xa7694a, [0, 0, 0.07]); b.box(0.62, 0.5, 0.02, 0.72, 0.72, -1.15, 0xc2a273, [0, 0, -0.1]);
  // palang kanan patah: tinggal separuh
  b.box(0.06, 0.07, 1.35, 1.55, 1.12, -0.5, KAYU, [0.05, 0, 0]); b.box(0.06, 0.07, 0.8, 1.6, 0.74, 0.62, KAYU, [0.62, 0, 0]);
  // rangka atap terlihat di bagian yang sengnya hilang
  for (const x of [-1.6, -0.55, 0.55, 1.6]) b.box(0.07, 0.08, 3.3, x, 2.2, 0, TUA, [miring, 0, 0]); for (const [y, z] of [[1.98, -1.2], [2.5, 1.2]]) b.box(3.5, 0.08, 0.08, 0, y - 0.04, z, TUA);
  for (let i = 0; i < 7; i++) { if (i === 4) continue; const pendek = i === 2 || i === 5; b.box(0.6, 0.03, pendek ? 2.5 : 3.5, -1.68 + i * 0.56, 2.3 + (i % 2) * 0.025 + (pendek ? 0.1 : 0), pendek ? 0.48 : 0, SENG[i % 6], [miring + (r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.05]); }
  // terpal biru menutup lubangnya, ujungnya menjuntai; ditindih batu dan ban
  b.box(1.35, 0.02, 2.1, 0.62, 2.29, -0.72, 0x2f6fb0, [miring, 0.05, 0]); b.box(1.2, 0.42, 0.02, 0.6, 1.62, -1.76, 0x2a639e, [0.12, 0.05, 0.03]);
  b.blob(0.12, 0.2, 2.36, -0.4, 0x8d8a84, 0.7); b.blob(0.1, 1.1, 2.25, -1.1, 0x7d7a74, 0.7); b.cyl(0.29, 0.29, 0.15, -0.95, 2.44, 0.35, 0x2f2f33, 12);
  // peti dipakai sebagai pijakan, bukan tangga
  b.box(0.7, 0.3, 0.42, 0.1, 0, 1.55, 0x9a744f, [0, 0.12, 0]); b.box(0.72, 0.03, 0.05, 0.1, 0.13, 1.765, 0x7d5b3d, [0, 0.12, 0]);
}

export function markas(b: Builder) {
  const t = L.TEMPAT.markas, r = rng(31);
  b.at(t.x, 0, t.z, t.rot, () => {
    gubuk(b, rng(58));
    b.collide(3.2, 2.5, 0, 0, 1.2); b.collide(4, 3.5, 0, 0, 3.4, 2.4);
    // papan lama miring, ditimpa tulisan geng
    b.at(0, 2.42, 1.25, 0, () => { b.box(1.7, 0.42, 0.03, 0, -0.2, -0.02, 0x7d5b3d, [0, 0, -0.09]); b.sign('MARKAS', 1.2, 0.34, 0.02, 0, 0.012, '#7d5b3d', '#f4ecd2'); });
    b.at(2.25, 0, 1.7, -0.25, () => { b.box(0.07, 1.15, 0.07, 0, 0, 0, 0x6f523a); b.box(0.98, 0.52, 0.03, 0, 0.78, 0.04, 0xb98f63, [0, 0, 0.05]); b.sign('SELAIN ANGGOTA', 0.86, 0.2, 0, 1.16, 0.062, '#b98f63', '#a3221a'); b.sign('DILARANG MASUK', 0.86, 0.2, 0, 0.94, 0.062, '#b98f63', '#a3221a'); b.collide(0.9, 0.1, 0, 0, 1.3); });
    // di lantainya: radio, komik, dan kotak petasan Dafa
    const y = 0.62;
    b.at(-1.05, y, 0.45, 0.35, () => { b.box(0.5, 0.28, 0.16, 0, 0, 0, 0x33363c); for (const s of [-1, 1]) b.cyl(0.09, 0.09, 0.02, s * 0.15, 0.1, 0.085, 0x8d9296, 12, [Math.PI / 2, 0, 0]); b.box(0.16, 0.06, 0.012, 0, 0.2, 0.085, 0xf4c95a); b.box(0.36, 0.03, 0.03, 0, 0.32, 0, 0x22242a); b.cyl(0.006, 0.006, 0.5, 0.22, 0.28, -0.03, 0xc3c8cc, 5, [0, 0, -0.45]); });
    for (let i = 0; i < 9; i++) b.box(0.2, 0.022, 0.28, 0.1 + (i % 3) * 0.02 - (i > 5 ? 0.35 : 0), y + (i % 6) * 0.024, 0.62 + (i > 5 ? 0.1 : 0), [0xc8402f, 0x3a74b8, 0xf0bd45, 0x4fa362, 0xe98a3c, 0x7a4fa3][i % 6], [0, (r() - 0.5) * 0.7, 0]);
    b.at(1.02, y, 0.4, -0.3, () => { b.box(0.46, 0.26, 0.34, 0, 0, 0, 0xa9805a); b.box(0.36, 0.14, 0.012, 0, 0.06, 0.176, 0xc8402f); for (let i = 0; i < 7; i++) b.cyl(0.02, 0.02, 0.2, -0.15 + i * 0.05, 0.2, (i % 2) * 0.08 - 0.04, 0xd83a2c, 6, [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.4]); });
    // bangku ban, ember berkarat, seng sandar
    for (const [x, z] of [[-2.5, 1.9], [-1.9, 2.5]]) { b.cyl(0.36, 0.36, 0.2, x, 0, z, 0x2a2b2f, 14); b.cyl(0.36, 0.36, 0.2, x, 0.2, z, 0x33353a, 14); b.collide(0.62, 0.62, x, z, 0.45); }
    b.box(1.3, 1.5, 0.03, -2.35, 0, -0.9, 0xa7694a, [0, 1.35, 0.16]); b.cyl(0.17, 0.2, 0.34, 2.4, 0, -0.6, 0x8f5d44, 10);
  });
  // rumput liar: tempat ini tidak pernah disapu
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 2.7 + r() * 2.4, p = L.diTapak(t, Math.cos(a) * d, Math.sin(a) * d * 0.95 - 0.5); if (L.tepiJalan(p.x, p.z) > 0.6 && L.keTapak(t, p.x, p.z).v < 2) rumpun(b, p.x, p.z, i, 0.9 + r() * 0.5); }
}

/** Dermaga bambu di kali dekat jalan kali: jalan masuk, lantai yang lebar, rak joran, kaleng umpan, dan ember. */
export function dermaga(b: Builder, scene: THREE.Scene) {
  const { h, jalan: J, lantai: T, rak, umpan } = L.DERMAGA, r = rng(41), BAMBU = [0xb8a068, 0xa58d57, 0xc4ae78, 0x96804c], pilih = () => BAMBU[Math.floor(r() * 4)], TALI = 0x4a3a28;
  const kiri = T.x - T.w / 2, kanan = T.x + T.w / 2, utara = T.z - T.d / 2, selatan = T.z + T.d / 2, awal = J.x - J.w / 2, ju = J.z - J.d / 2, js = J.z + J.d / 2;
  // bilah lantai melintang, di atas dua gelagar panjang
  const bilah = (x0: number, x1: number, z: number, d: number) => { for (let x = x0 + 0.055; x < x1; x += 0.112) b.add(new THREE.CylinderGeometry(0.052, 0.052, d + (r() - 0.5) * 0.1, 7).rotateX(Math.PI / 2), pilih(), x, h - 0.052 + (r() - 0.5) * 0.008, z + (r() - 0.5) * 0.04); };
  bilah(awal, kiri, J.z, J.d); bilah(kiri, kanan, T.z, T.d);
  const panjang = (x0: number, x1: number, y: number, z: number, t = 0.05) => b.add(new THREE.CylinderGeometry(t, t, x1 - x0, 7).rotateZ(Math.PI / 2), pilih(), (x0 + x1) / 2, y, z), lintang = (x: number, y: number, z0: number, z1: number, t = 0.05) => b.add(new THREE.CylinderGeometry(t, t, z1 - z0, 7).rotateX(Math.PI / 2), pilih(), x, y, (z0 + z1) / 2);
  for (const z of [ju + 0.25, js - 0.25]) panjang(awal, kanan, h - 0.15, z); for (const z of [utara + 0.2, selatan - 0.2]) panjang(kiri, kanan, h - 0.15, z); for (const x of [kiri + 0.15, kanan - 0.15]) lintang(x, h - 0.23, utara, selatan);
  // tiang menancap ke dasar kali; yang di pinggir naik jadi pagar pendek
  const tiang = (x: number, z: number, atas: number) => { b.cyl(0.06, 0.055, atas + 1.5, x, -1.5, z, pilih(), 8, [(r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.03]); b.cyl(0.072, 0.072, 0.07, x, h - 0.2, z, TALI, 8); if (atas > 0.4) b.cyl(0.066, 0.066, 0.05, x, 0.55, z, TALI, 8); };
  for (const x of [awal + 0.35, awal + 2.2]) for (const z of [ju - 0.06, js + 0.06]) tiang(x, z, 0.72);
  for (const x of [kiri + 0.02, T.x, kanan - 0.04]) for (const z of [utara - 0.05, selatan + 0.05]) tiang(x, z, x > kanan - 1 ? 0.3 : 0.72); for (const z of [ju - 0.06, js + 0.06]) tiang(kiri, z, 0.72);
  for (const z of [ju - 0.06, js + 0.06]) panjang(awal + 0.25, kiri, 0.58, z, 0.036); for (const z of [utara - 0.05, selatan + 0.05]) panjang(kiri, T.x + 0.1, 0.58, z, 0.036); lintang(kiri, 0.58, utara, ju, 0.036); lintang(kiri, 0.58, js, selatan, 0.036);
  for (const z of [ju - 0.06, js + 0.06]) b.collide(J.w - 0.2, 0.12, J.x + 0.1, z, 0.7); for (const z of [utara - 0.05, selatan + 0.05]) b.collide(T.w, 0.12, T.x, z, 0.7);
  b.collide(0.12, ju - utara, kiri, (ju + utara) / 2, 0.7); b.collide(0.12, selatan - js, kiri, (selatan + js) / 2, 0.7); b.collide(0.12, T.d, kanan, T.z, 0.3);
  // rak joran: dua tiang kecil berpalang, tiga joran bersandar. Yang tengah bisa dipinjam
  for (const z of [rak.z - 0.36, rak.z + 0.36]) b.cyl(0.03, 0.026, 1.05, rak.x, h, z, pilih(), 7); lintang(rak.x, h + 0.95, rak.z - 0.42, rak.z + 0.42, 0.024); lintang(rak.x + 0.1, h + 0.05, rak.z - 0.4, rak.z + 0.4, 0.03); b.at(rak.x + 0.04, 0, rak.z, 0, () => b.collide(0.16, 0.84, 0, 0, h + 1));
  const miring = 0.1; for (const s of [-1, 1]) { b.at(rak.x + 0.13, h, rak.z + s * 0.24, 0, () => { b.add(new THREE.CylinderGeometry(0.005, 0.016, 2.5 + s * 0.12, 6).translate(0, 1.25, 0), 0xb98f4a, 0, 0, 0, [s * 0.03, 0, miring]); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8).translate(0, 0.15, 0), s < 0 ? 0x3f6f8a : 0x7a3428, 0, 0, 0, [s * 0.03, 0, miring]); b.add(new THREE.SphereGeometry(0.035, 10, 7).translate(0.02, 1.1, 0), 0xe23f2f, 0, 0, 0, [s * 0.03, 0, miring]); }); }
  const pinjam = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.016, 2.6, 6).translate(0, 1.3, 0), toon({ color: 0xb98f4a })); pinjam.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8).translate(0, 0.15, 0), toon({ color: 0x5a3b2c }))); pinjam.name = 'joran pinjaman'; pinjam.position.set(rak.x + 0.13, h, rak.z); pinjam.rotation.z = miring; pinjam.castShadow = true; scene.add(pinjam);
  // kaleng bekas berisi tanah dan cacing, ember, dan peti pendek untuk duduk
  const kaleng = (x: number, z: number, cat: number) => { b.cyl(0.062, 0.062, 0.13, x, h, z, cat, 12); b.cyl(0.064, 0.064, 0.012, x, h + 0.122, z, 0xb9bdc0, 12); b.cyl(0.054, 0.054, 0.012, x, h + 0.126, z, 0x4a3222, 12); for (const [a, c] of [[0.6, 0.022], [2.9, 0.026], [4.6, 0.016]]) b.add(new THREE.TorusGeometry(0.014, 0.0045, 5, 9, 3.6), 0xc9776b, x + Math.cos(a) * c, h + 0.142, z + Math.sin(a) * c, [1.2, a, 0]); };
  kaleng(umpan.x, umpan.z, 0xc8402f); kaleng(L.DERMAGA.rizky.x, L.DERMAGA.rizky.z - 0.34, 0x3f7f5a);
  b.cyl(0.115, 0.15, 0.27, 65.05, h, selatan - 0.32, 0x3a74b8, 14); b.cyl(0.13, 0.13, 0.01, 65.05, h + 0.2, selatan - 0.32, 0x8fb9c9, 14); b.add(new THREE.TorusGeometry(0.15, 0.007, 5, 18), 0x24507f, 65.05, h + 0.27, selatan - 0.32);
  b.box(0.5, 0.26, 0.34, kiri + 0.45, h, selatan - 0.32, 0xa9805a, [0, 0.12, 0]); for (const y of [0.06, 0.16]) b.box(0.52, 0.02, 0.36, kiri + 0.45, h + y, selatan - 0.32, 0x7d5b3d, [0, 0.12, 0]); b.collide(0.5, 0.34, kiri + 0.45, selatan - 0.32, h + 0.26);
}
