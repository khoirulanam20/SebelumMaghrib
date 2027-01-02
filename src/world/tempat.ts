import * as THREE from 'three';
import { KANVAS, cahaya, soft } from '../core/materials';
import { kainBendera } from './bendera';
import { Builder, rng, toon } from './builder';
import * as L from './layout';
import { rumpun } from './tumbuhan';

// Dua tempat main anak-anak: benteng kayu di belakang rumah Mbah, dan markas geng di kebun bambu dekat pintu air.
// Bentuknya dari tools/blender/markas.py. Yang di sini hanya letak, tabrakan, tulisan di papannya, dan api tungkunya.

/** Satu tulisan cat di papan: teks, lebar, tinggi, letak tengahnya, putar dan miring papannya, dan warnanya. */
interface Coret { kata: string; w: number; h: number; x: number; y: number; z: number; rot?: number; miring?: number; cat: string }
/** Huruf kuas tulisan tangan di atas papan kayunya. Semua tulisan satu tempat memakai satu gambar dan satu mesh. Ikut gelap saat malam. */
function coretan(b: Builder, scene: THREE.Scene, daftar: Coret[]) {
  const c = document.createElement('canvas'), T = 128; c.width = 1024; c.height = T * daftar.length; const g = c.getContext('2d', KANVAS)!, r = rng(daftar.length * 7), P: number[] = [], N: number[] = [], U: number[] = [], v = new THREE.Vector3();
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
  daftar.forEach((d, i) => {
    const lebar = Math.min(1020, (d.w / d.h) * T); let k = 104; do g.font = `800 ${k}px "Baloo 2", sans-serif`; while (g.measureText(d.kata).width > lebar - 24 && --k > 20);
    let x = lebar / 2 - g.measureText(d.kata).width / 2; g.fillStyle = g.strokeStyle = d.cat; g.lineWidth = 3;
    for (const h of d.kata) { const w = g.measureText(h).width; g.save(); g.translate(x + w / 2, T * (i + 0.53) + (r() - 0.5) * 9); g.rotate((r() - 0.5) * 0.13); g.fillText(h, 0, 0); g.strokeText(h, 0, 0); if (h !== ' ' && r() < 0.28) g.fillRect((r() - 0.5) * w * 0.4, k * 0.2, 3.5, k * (0.18 + r() * 0.16)); /* cat yang meleleh */ g.restore(); x += w; }
    b.at(d.x, 0, d.z, d.rot ?? 0, () => {
      const q = b.letak(0, 0), m = new THREE.Matrix4().makeRotationY(q.rot).multiply(new THREE.Matrix4().makeRotationZ(d.miring ?? 0)).setPosition(q.x, d.y, q.z), n = new THREE.Vector3(Math.sin(q.rot), 0, Math.cos(q.rot));
      for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set((a * d.w) / 2, (e * d.h) / 2, 0).applyMatrix4(m); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); U.push(((a + 1) / 2) * (lebar / c.width), 1 - (i + (1 - e) / 2) / daftar.length); }
    });
  });
  const t = new THREE.CanvasTexture(c), geo = new THREE.BufferGeometry(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const mesh = new THREE.Mesh(geo, soft({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); mesh.receiveShadow = true; mesh.name = 'coretan'; scene.add(mesh);
}

export function benteng(b: Builder, scene: THREE.Scene) {
  const t = L.TEMPAT.benteng;
  b.at(t.x, 0, t.z, t.rot, () => {
    b.prop('benteng', 0, 0, 0);
    // sarung di tiang bambu benteng
    kainBendera(b, { x: 1.575, y: 3.28, z: 1.07, w: 0.84, h: 0.5, arah: Math.atan2(1, 0.12), kibar: 0.08, warna: (u, v) => { const k = Math.floor(u * 7) % 4, gelap = Math.floor(v * 5) % 3 === 1; return k === 1 ? (gelap ? 0xcfc2a2 : 0xf1e3c2) : k === 3 ? (gelap ? 0x541c24 : 0x6f2530) : gelap ? 0x8f3024 : 0xb5402f; } });
    coretan(b, scene, [{ kata: 'ANAK KECIL BOLEH', w: 0.84, h: 0.2, x: 0.985, y: 1.124, z: 1.1665, miring: 0.013, cat: '#3f2716' }]);
    b.collide(2.9, 0.12, 0, -1.12, 1.5); for (const s of [-1, 1]) b.collide(0.12, 2.2, s * 1.47, 0, 1.3); b.collide(1.02, 0.12, -0.95, 1.12, 1.3); b.collide(0.94, 0.12, 0.99, 1.12, 1.3); b.collide(3.4, 2.8, 0, 0, 2.3, 1.9);
  });
  // lingkaran kelereng di tanah depan benteng
  const k = L.PLACES.kelereng; b.at(k.x, 0, k.z, 0, () => {
    b.cyl(1.75, 1.75, 0.02, 0, 0.004, 0, 0xb8946a, 32);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; b.box(0.2, 0.012, 0.03, Math.cos(a) * L.LINGKARAN, 0.02, Math.sin(a) * L.LINGKARAN, 0xefe0bd, [0, -a + Math.PI / 2, 0]); }
  });
}

/** Gubuk tua di kebun bambu: tiang kayu miring, dinding tambal sulam, atap satu sisi yang bolong dan ditutup terpal. Lantainya setinggi 0,61 m; radionya di (-1,05, 0,45). */
export function markas(b: Builder, scene: THREE.Scene) {
  const t = L.TEMPAT.markas, r = rng(31);
  b.at(t.x, 0, t.z, t.rot, () => {
    b.prop('markas', 0, 0, 0);
    b.collide(3.2, 2.5, 0, 0, 1.2); b.collide(4, 3.5, 0, 0, 3.4, 2.4);
    const depan = { rot: -0.25, cat: '#9c2018', w: 0.86, h: 0.18 }, s = Math.sin(-0.25) * 0.066, c = Math.cos(-0.25) * 0.066;
    coretan(b, scene, [{ kata: 'MARKAS', w: 1.25, h: 0.34, x: 0, y: 2.42, z: 1.672, miring: -0.0455, cat: '#f4ecd2' }, { ...depan, kata: 'SELAIN ANGGOTA', x: 2.25 + s, y: 1.19, z: 1.7 + c, miring: 0.03 }, { ...depan, kata: 'DILARANG MASUK', x: 2.25 + s, y: 0.95, z: 1.7 + c, miring: -0.025 }]);
    b.at(2.25, 0, 1.7, -0.25, () => b.collide(0.9, 0.1, 0, 0, 1.3));
    for (const [x, z] of [[-2.5, 1.9], [-1.9, 2.5]]) b.collide(0.62, 0.62, x, z, 0.45);
    b.collide(0.7, 0.34, 0.1, 1.44, 0.3); b.collide(0.3, 0.3, 2.4, -0.6, 0.34); b.collide(0.36, 1.3, -1.84, -0.62, 1.45); // peti pijakan, ember, dan seng yang bersandar
  });
  // rumput liar: tempat ini tidak pernah disapu
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 2.7 + r() * 2.4, p = L.diTapak(t, Math.cos(a) * d, Math.sin(a) * d * 0.95 - 0.5); if (L.tepiJalan(p.x, p.z) > 0.6 && L.keTapak(t, p.x, p.z).v < 2) rumpun(b, p.x, p.z, i, 0.9 + r() * 0.5); }
}

/** Tungku bata masak-masakan di samping benteng, dengan terpal dan tikarnya. */
export function tungku(b: Builder, scene: THREE.Scene) {
  const t = L.PLACES.tungku, rot = 0.35; b.prop('alas_main', t.x + 2.25, 0, t.z + 0.6); b.prop('tungku', t.x, 0, t.z, rot); b.at(t.x, 0, t.z, 0, () => b.collide(0.7, 0.7, 0, 0, 0.6));
  // lidah api: kuning di pangkal, jingga di ujung yang menjilat pantat panci. Goyangnya lewat matriks, satu mesh
  const daftar: [number, number, number, number][] = [[0, 0.02, 0.2, 0.05], [-0.07, 0.05, 0.16, 0.038], [0.075, 0.03, 0.17, 0.04], [-0.03, -0.06, 0.19, 0.042], [0.04, 0.1, 0.13, 0.032], [-0.05, 0.13, 0.09, 0.026]], P: number[] = [], C: number[] = [], bawah = new THREE.Color(0xffd873), atas = new THREE.Color(0xff5a14), w = new THREE.Color();
  for (const [x, z, h, j] of daftar) {
    const titik = (i: number, k: number) => { const u = i / 6, a = (k / 7) * 6.2832 + u * 1.6, q = j * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.78)) ** 0.8 * (1 - u * 0.35), l = Math.sin(u * 4 + x * 60) * 0.016 * u; return [x + Math.cos(a) * q + l, 0.03 + h * u, z + Math.sin(a) * q + l * 0.6, u]; };
    for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) for (const [e, f] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) { const q = titik(i + e, k + f); P.push(q[0], q[1], q[2]); w.lerpColors(bawah, atas, q[3] ** 0.8).toArray(C, C.length); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeBoundingSphere();
  const api = new THREE.Mesh(geo, cahaya.api), dasar = new THREE.Matrix4().makeRotationY(rot).setPosition(t.x, 0, t.z), goyang = new THREE.Matrix4(); api.name = 'api tungku'; api.matrixAutoUpdate = api.matrixWorldAutoUpdate = false; api.matrixWorld.copy(dasar);
  api.onBeforeRender = () => { const s = performance.now() / 1000, x = Math.sin(s * 7.3) * 0.09 + Math.sin(s * 12.1) * 0.05, z = Math.cos(s * 6.1) * 0.08, y = 1 + Math.sin(s * 9.7) * 0.1 + Math.sin(s * 15.3) * 0.05; goyang.set(1, x, 0, -x * 0.03, 0, y, 0, 0.03 * (1 - y), 0, z, 1, -z * 0.03, 0, 0, 0, 1); api.matrixWorld.multiplyMatrices(dasar, goyang); };
  scene.add(api);
}

/** Dermaga bambu di kali dekat jalan kali: jalan masuk, lantai yang lebar, rak joran, kaleng umpan, dan ember. */
export function dermaga(b: Builder, scene: THREE.Scene) {
  const { h, jalan: J, lantai: T, rak, umpan } = L.DERMAGA, r = rng(41), BAMBU = [0xb8a068, 0xa58d57, 0xc4ae78, 0x96804c, 0x9d9675, 0x857a52], pilih = () => BAMBU[Math.floor(r() * 4)], /** Bilah lantai: sebagian sudah kelabu kena hujan. */ lapuk = () => (r() < 0.3 ? BAMBU[4 + Math.floor(r() * 2)] : pilih()), /** Yang di bawah lantai lembap dan gelap. */ LEMBAP = [0x7d7148, 0x6f6a44], LUMUT = 0x59633a, TALI = 0x4a3a28;
  const kiri = T.x - T.w / 2, kanan = T.x + T.w / 2, utara = T.z - T.d / 2, selatan = T.z + T.d / 2, awal = J.x - J.w / 2, ju = J.z - J.d / 2, js = J.z + J.d / 2;
  // bilah lantai melintang, di atas dua gelagar panjang. Semua bambunya berserat dan warnanya tidak rata
  b.pakai('kayu', () => {
  const bilah = (x0: number, x1: number, z: number, d: number) => { for (let x = x0 + 0.055; x < x1; x += 0.112) b.add(new THREE.CylinderGeometry(0.052, 0.052, d + (r() - 0.5) * 0.1, 7).rotateX(Math.PI / 2), lapuk(), x, h - 0.052 + (r() - 0.5) * 0.008, z + (r() - 0.5) * 0.04); };
  bilah(awal, kiri, J.z, J.d); bilah(kiri, kanan, T.z, T.d);
  const panjang = (x0: number, x1: number, y: number, z: number, t = 0.05) => b.add(new THREE.CylinderGeometry(t, t, x1 - x0, 7).rotateZ(Math.PI / 2), pilih(), (x0 + x1) / 2, y, z), lintang = (x: number, y: number, z0: number, z1: number, t = 0.05) => b.add(new THREE.CylinderGeometry(t, t, z1 - z0, 7).rotateX(Math.PI / 2), pilih(), x, y, (z0 + z1) / 2);
  const gelagar = (x0: number, x1: number, z: number) => b.add(new THREE.CylinderGeometry(0.05, 0.05, x1 - x0, 7).rotateZ(Math.PI / 2), LEMBAP[0], (x0 + x1) / 2, h - 0.15, z);
  for (const z of [ju + 0.25, js - 0.25]) gelagar(awal, kanan, z); for (const z of [utara + 0.2, selatan - 0.2]) gelagar(kiri, kanan, z); for (const x of [kiri + 0.15, kanan - 0.15]) b.add(new THREE.CylinderGeometry(0.05, 0.05, selatan - utara, 7).rotateX(Math.PI / 2), LEMBAP[1], x, h - 0.23, T.z);
  // tiang menancap ke dasar kali; yang di pinggir naik jadi pagar pendek
  const tiang = (x: number, z: number, atas: number) => { b.cyl(0.06, 0.055, atas + 1.5, x, -1.5, z, pilih(), 8, [(r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.03]); b.cyl(0.072, 0.072, 0.07, x, h - 0.2, z, TALI, 8); if (atas > 0.4) b.cyl(0.066, 0.066, 0.05, x, 0.55, z, TALI, 8); if (x > kiri - 0.5) b.cyl(0.067, 0.064, 0.62, x, L.RIVER_WATER - 0.2, z, LUMUT, 8); }; // yang berdiri di air berlumut di garis airnya
  for (const x of [awal + 0.35, awal + 2.2]) for (const z of [ju - 0.06, js + 0.06]) tiang(x, z, 0.72);
  for (const x of [kiri + 0.02, T.x, kanan - 0.04]) for (const z of [utara - 0.05, selatan + 0.05]) tiang(x, z, x > kanan - 1 ? 0.3 : 0.72); for (const z of [ju - 0.06, js + 0.06]) tiang(kiri, z, 0.72);
  for (const z of [ju - 0.06, js + 0.06]) panjang(awal + 0.25, kiri, 0.58, z, 0.036); for (const z of [utara - 0.05, selatan + 0.05]) panjang(kiri, T.x + 0.1, 0.58, z, 0.036); lintang(kiri, 0.58, utara, ju, 0.036); lintang(kiri, 0.58, js, selatan, 0.036);
  for (const z of [ju - 0.06, js + 0.06]) b.collide(J.w - 0.2, 0.12, J.x + 0.1, z, 0.7); for (const z of [utara - 0.05, selatan + 0.05]) b.collide(T.w, 0.12, T.x, z, 0.7);
  b.collide(0.12, ju - utara, kiri, (ju + utara) / 2, 0.7); b.collide(0.12, selatan - js, kiri, (selatan + js) / 2, 0.7); b.collide(0.12, T.d, kanan, T.z, 0.3);
  // rak joran: dua tiang kecil berpalang, tiga joran bersandar. Yang tengah bisa dipinjam
  for (const z of [rak.z - 0.36, rak.z + 0.36]) b.cyl(0.03, 0.026, 1.05, rak.x, h, z, pilih(), 7); lintang(rak.x, h + 0.95, rak.z - 0.42, rak.z + 0.42, 0.024); lintang(rak.x + 0.1, h + 0.05, rak.z - 0.4, rak.z + 0.4, 0.03); b.at(rak.x + 0.04, 0, rak.z, 0, () => b.collide(0.16, 0.84, 0, 0, h + 1));
  }, true);
  const miring = 0.1; for (const s of [-1, 1]) { b.at(rak.x + 0.13, h, rak.z + s * 0.24, 0, () => { b.add(new THREE.CylinderGeometry(0.005, 0.016, 2.5 + s * 0.12, 6).translate(0, 1.25, 0), 0xb98f4a, 0, 0, 0, [s * 0.03, 0, miring]); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8).translate(0, 0.15, 0), s < 0 ? 0x3f6f8a : 0x7a3428, 0, 0, 0, [s * 0.03, 0, miring]); b.add(new THREE.SphereGeometry(0.035, 10, 7).translate(0.02, 1.1, 0), 0xe23f2f, 0, 0, 0, [s * 0.03, 0, miring]); }); }
  const pinjam = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.016, 2.6, 6).translate(0, 1.3, 0), toon({ color: 0xb98f4a })); pinjam.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8).translate(0, 0.15, 0), toon({ color: 0x5a3b2c }))); pinjam.name = 'joran pinjaman'; pinjam.position.set(rak.x + 0.13, h, rak.z); pinjam.rotation.z = miring; pinjam.castShadow = true; scene.add(pinjam);
  // kaleng bekas berisi tanah dan cacing, ember, dan peti pendek untuk duduk
  const kaleng = (x: number, z: number, cat: number) => { b.cyl(0.062, 0.062, 0.13, x, h, z, cat, 12); b.cyl(0.064, 0.064, 0.012, x, h + 0.122, z, 0xb9bdc0, 12); b.cyl(0.054, 0.054, 0.012, x, h + 0.126, z, 0x4a3222, 12); for (const [a, c] of [[0.6, 0.022], [2.9, 0.026], [4.6, 0.016]]) b.add(new THREE.TorusGeometry(0.014, 0.0045, 5, 9, 3.6), 0xc9776b, x + Math.cos(a) * c, h + 0.142, z + Math.sin(a) * c, [1.2, a, 0]); };
  kaleng(umpan.x, umpan.z, 0xc8402f); kaleng(L.DERMAGA.rizky.x, L.DERMAGA.rizky.z - 0.34, 0x3f7f5a);
  b.cyl(0.115, 0.15, 0.27, 65.05, h, selatan - 0.32, 0x3a74b8, 14); b.cyl(0.13, 0.13, 0.01, 65.05, h + 0.2, selatan - 0.32, 0x8fb9c9, 14); b.add(new THREE.TorusGeometry(0.15, 0.007, 5, 18), 0x24507f, 65.05, h + 0.27, selatan - 0.32);
  b.box(0.5, 0.26, 0.34, kiri + 0.45, h, selatan - 0.32, 0xa9805a, [0, 0.12, 0]); for (const y of [0.06, 0.16]) b.box(0.52, 0.02, 0.36, kiri + 0.45, h + y, selatan - 0.32, 0x7d5b3d, [0, 0.12, 0]); b.collide(0.5, 0.34, kiri + 0.45, selatan - 0.32, h + 0.26);
}
