import * as THREE from 'three';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import type { Builder } from './builder';
import { DIPAN, LANGIT, LANTAI, LEMARI, PINTU_KAMAR, SAJADAH } from './kamarMbahLetak';
import { BUDI, KAMAR_MBAH, TEMPAT, diTapak } from './layout';

const { u0, u1, v0, v1 } = KAMAR_MBAH, P = PINTU_KAMAR, L = LANTAI, mu = (u0 + u1) / 2, // 3 cm sebelum tembok rumah, supaya tidak sebidang
  mv = (v0 + v1 - 0.03) / 2, lebar = u1 - u0, dalam = v1 - v0 - 0.03;
const TEMBOK = 0xe6dcc2, KAYU = 0x7a5437, TUA = 0x573a26, halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
const LAYER = 2, LAYER_BAYANGAN = 3;
type Sisi = 'inti' | 'utara' | 'selatan' | 'barat' | 'timur' | 'langit';

/** Potong satu segitiga dengan garis tegak atau datar: sisi `s` dari sumbu `k` pada nilai `n` yang disimpan. Tiap titik berisi semua atributnya. */
function iris(q: number[][], k: number, n: number, s: 1 | -1) {
  const out: number[][] = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], da = (a[k] - n) * s, db = (b[k] - n) * s; if (da >= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push(a.map((v, j) => v + (b[j] - v) * t)); } }); return out;
}
/** Dinding belakang rumah dari kampung_dalam: jendelanya digeser ke kanan, kalendernya ke kiri, dan di antaranya dibuat celah pintu. */
function lubangi(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; const lama = m.geometry, nama = Object.keys(lama.attributes), ukuran = nama.map((n) => lama.attributes[n].itemSize), awal = nama.indexOf('position'), geser = ukuran.slice(0, awal).reduce((a, b) => a + b, 0);
    const p = lama.attributes.position, v = new THREE.Vector3(); let rata = true; for (let i = 0; i < p.count && rata; i++) rata = Math.abs(p.getZ(i) - v1) < 0.004; // tembok polosnya
    const titik = Array.from({ length: p.count }, (_, i) => { const r: number[] = []; nama.forEach((n, k) => { for (let c = 0; c < ukuran[k]; c++) r.push(lama.attributes[n].getComponent(i, c)); }); v.fromBufferAttribute(p, i); if (!rata && v.y > 1.1 && v.z < -2.85) { if (v.x > 1.1 && v.x < 2.35) r[geser] += 0.27; else if (v.x > 0.57 && v.x < 0.99 && v.y > 1.75 && v.y < 2.35) r[geser] -= 0.68; } return r; });
    const n = lama.index, isi: number[] = [], jumlah = n ? n.count : p.count, x = geser, y = geser + 1, taruh = (q: number[][]) => { for (let i = 2; i < q.length; i++) isi.push(...q[0], ...q[i - 1], ...q[i]); };
    for (let i = 0; i < jumlah; i += 3) {
      const q = [0, 1, 2].map((k) => titik[n ? n.getX(i + k) : i + k]), dekat = q.every((a) => a[geser + 2] < v1 + 0.035); if (!dekat || q.every((a) => a[x] <= P.u0) || q.every((a) => a[x] >= P.u1) || q.every((a) => a[y] >= P.atas)) { taruh(q); continue; }
      const kiri = iris(q, x, P.u0, -1), kanan = iris(q, x, P.u1, 1), atas = iris(iris(iris(q, x, P.u0, 1), x, P.u1, -1), y, P.atas, 1); for (const a of [kiri, kanan, atas]) if (a.length > 2) taruh(a);
    }
    const g = new THREE.BufferGeometry(), langkah = ukuran.reduce((a, b) => a + b, 0), N = isi.length / langkah; let mulai = 0;
    nama.forEach((a, k) => { const w = new Float32Array(N * ukuran[k]); for (let i = 0; i < N; i++) for (let c = 0; c < ukuran[k]; c++) w[i * ukuran[k] + c] = isi[i * langkah + mulai + c]; g.setAttribute(a, new THREE.BufferAttribute(w, ukuran[k])); mulai += ukuran[k]; }); m.geometry = g;
  });
}

function rakit(sisi: Sisi) {
  const r = new Rakit(), t = 0.06, lis = (w: number, d: number, u: number, v: number) => r.kotak(w, 0.1, d, u, L + 0.05, v, TUA);
  if (sisi === 'barat') { r.kotak(t, LANGIT - L, dalam, u0 - t / 2, (L + LANGIT) / 2, mv, TEMBOK); lis(0.03, dalam, u0 + 0.015, mv); }
  if (sisi === 'timur') {
    r.kotak(t, LANGIT - L, dalam, u1 + t / 2, (L + LANGIT) / 2, mv, TEMBOK); lis(0.03, dalam, u1 - 0.015, mv);
    // jendela papan yang ditutup malam-malam
    r.kotak(0.04, 0.92, 0.78, u1 - 0.02, 1.62, -4.15, TUA); for (const s of [-1, 1]) { r.kotak(0.03, 0.8, 0.32, u1 - 0.045, 1.62, -4.15 + s * 0.17, KAYU); for (let i = 0; i < 5; i++) r.kotak(0.012, 0.02, 0.28, u1 - 0.063, 1.32 + i * 0.15, -4.15 + s * 0.17, 0x8d6546); } r.kotak(0.03, 0.04, 0.2, u1 - 0.07, 1.6, -4.15, 0x9aa0a4);
  }
  if (sisi === 'utara') {
    r.kotak(lebar + 2 * t, LANGIT - L, t, mu, (L + LANGIT) / 2, v0 - t / 2, TEMBOK); lis(lebar, 0.03, mu, v0 + 0.015);
    // foto Mbahkung: berpeci, berkemeja putih
    const f = 0.28, z = v0; r.kotak(0.42, 0.54, 0.03, f, 1.86, z + 0.015, TUA); r.kotak(0.35, 0.47, 0.012, f, 1.86, z + 0.034, 0xcdb994); r.kotak(0.31, 0.43, 0.008, f, 1.86, z + 0.041, 0xb9c3b4);
    r.bola(0.1, f, 1.71, z + 0.045, 0xf1ece0, [1.25, 0.75, 0.08]); r.bola(0.068, f, 1.87, z + 0.05, 0xb07a54, [0.92, 1.1, 0.12]); r.kotak(0.125, 0.06, 0.012, f, 1.955, z + 0.056, 0x1f1d1f); for (const s of [-1, 1]) r.bola(0.007, f + s * 0.025, 1.88, z + 0.06, 0x2a201c, [1, 1, 0.4]); r.kotak(0.04, 0.008, 0.004, f, 1.835, z + 0.06, 0x7b4a35); r.kotak(0.03, 0.009, 0.004, f, 1.85, z + 0.061, 0x8f8a84);
    r.ruas([f - 0.12, 2.13, z + 0.02], [f, 2.26, z + 0.012], 0.004, 0x5a4a3c); r.ruas([f + 0.12, 2.13, z + 0.02], [f, 2.26, z + 0.012], 0.004, 0x5a4a3c);
  }
  if (sisi === 'selatan') { const z = v1 - 0.09, h = LANGIT - L; r.kotak(P.u0 - u0, h, t, (u0 + P.u0) / 2, L + h / 2, z, TEMBOK); r.kotak(u1 - P.u1, h, t, (P.u1 + u1) / 2, L + h / 2, z, TEMBOK); r.kotak(P.u1 - P.u0, LANGIT - P.atas, t, P.u, (P.atas + LANGIT) / 2, z, TEMBOK); }
  if (sisi === 'langit') { r.kotak(lebar, 0.05, dalam, mu, LANGIT + 0.025, mv, 0xd9cfb8); for (const s of [-0.8, 0, 0.8]) r.kotak(lebar, 0.03, 0.05, mu, LANGIT - 0.015, mv + s, KAYU); }
  if (sisi === 'inti') {
    // tegel, kusen pintu, dan ambangnya
    for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) { const w = lebar / 9, d = (dalam + 0.05) / 9; r.kotak(w - 0.008, 0.02, d - 0.008, u0 + (i + 0.5) * w, L - 0.01, v0 + (k + 0.5) * d, (i + k) % 2 ? 0xc7b294 : 0xb8a384); } r.kotak(lebar, 0.012, dalam, mu, L - 0.016, mv, 0x8d7c66);
    for (const u of [P.u0 + 0.025, P.u1 - 0.025]) r.kotak(0.05, P.atas - L, 0.17, u, (L + P.atas) / 2, v1 - 0.045, KAYU); r.kotak(P.u1 - P.u0 + 0.1, 0.06, 0.18, P.u, P.atas + 0.01, v1 - 0.045, KAYU); r.ruas([P.u0 + 0.05, P.atas - 0.07, P.v], [P.u1 - 0.05, P.atas - 0.07, P.v], 0.008, 0xb9a06a);
    // dipan kayu: kaki, papan kepala dan kaki, kasur kapuk, bantal, dan tiang kelambu
    const D = DIPAN, a = D.u - D.w / 2, b = D.u + D.w / 2, k = D.v - D.d / 2, q = D.v + D.d / 2; for (const u of [a + 0.03, b - 0.03]) for (const v of [k + 0.03, q - 0.03]) { r.kotak(0.055, 0.34, 0.055, u, L + 0.17, v, TUA); r.kotak(0.03, 1.32, 0.03, u, L + 0.98, v, KAYU); }
    r.kotak(D.w, 0.07, D.d, D.u, L + 0.27, D.v, KAYU); r.kotak(D.w, 0.42, 0.04, D.u, L + 0.52, k + 0.02, KAYU); for (let i = 0; i < 6; i++) r.kotak(0.035, 0.26, 0.012, a + 0.12 + i * 0.136, L + 0.54, k + 0.045, 0x8d6546); r.kotak(D.w, 0.16, 0.04, D.u, L + 0.38, q - 0.02, KAYU);
    r.kotak(D.w - 0.05, 0.13, D.d - 0.09, D.u, D.atas - 0.065, D.v, 0xe8e2d2); for (let i = 0; i < 7; i++) r.kotak(0.045, 0.004, D.d - 0.09, a + 0.1 + i * 0.12, D.atas + 0.001, D.v, 0x9fb3c0); r.bola(0.2, D.u, D.atas + 0.045, k + 0.24, 0xf0e8d6, [1.5, 0.36, 0.85]);
    for (const u of [a + 0.03, b - 0.03]) r.kotak(0.03, 0.03, D.d - 0.05, u, L + 1.64, D.v, KAYU); for (const v of [k + 0.03, q - 0.03]) r.kotak(D.w - 0.05, 0.03, 0.03, D.u, L + 1.64, v, KAYU);
    // kelambu yang diikat di tiang kakinya
    r.ruas([b - 0.03, L + 1.55, q - 0.08], [b - 0.02, L + 0.75, q - 0.05], 0.05, 0xf2efe6); r.ruas([b - 0.02, L + 0.72, q - 0.05], [b - 0.03, L + 0.42, q - 0.08], 0.062, 0xe9e5da); r.kotak(0.1, 0.03, 0.1, b - 0.02, L + 0.74, q - 0.05, 0xb5564a);
    // lemari kecil: dua pintu, taplak renda, jam weker, dan Al-Qur'an
    const E = LEMARI, x = E.u - E.w / 2; r.kotak(E.w, E.h - 0.08, E.d, E.u, L + 0.08 + (E.h - 0.08) / 2 - 0.02, E.v, KAYU); r.kotak(E.w + 0.04, 0.035, E.d + 0.05, E.u - 0.01, L + E.h - 0.01, E.v, TUA); for (const s of [-1, 1]) { r.kotak(0.02, 0.78, E.d / 2 - 0.04, x - 0.01, L + 0.52, E.v + s * E.d / 4, 0x8d6546); r.bola(0.016, x - 0.03, L + 0.55, E.v + s * 0.045, 0xb9a06a); for (const w of [-1, 1]) r.kotak(0.06, 0.07, 0.06, E.u + w * (E.w / 2 - 0.04), L + 0.035, E.v + s * (E.d / 2 - 0.04), TUA); }
    r.kotak(E.w - 0.04, 0.006, 0.5, E.u, L + E.h + 0.011, E.v, 0xf3efe4); r.kotak(0.17, 0.045, 0.23, E.u + 0.03, L + E.h + 0.036, E.v + 0.13, 0x2f6b45); r.kotak(0.012, 0.004, 0.17, E.u + 0.03, L + E.h + 0.06, E.v + 0.13, 0xd8b95a);
    r.tambah(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 16), 0xb5564a, [E.u - 0.06, L + E.h + 0.075, E.v - 0.02], [0, 0, Math.PI / 2]); r.tambah(new THREE.CylinderGeometry(0.042, 0.042, 0.004, 16), 0xf6f1e2, [E.u - 0.08, L + E.h + 0.075, E.v - 0.02], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) r.bola(0.017, E.u - 0.06, L + E.h + 0.13, E.v - 0.02 + s * 0.028, 0xb9a06a);
    r.tambah(new THREE.CylinderGeometry(0.055, 0.07, 0.03, 14), TUA, [E.u + 0.02, L + E.h + 0.03, E.v - 0.2]); r.ruas([E.u + 0.02, L + E.h + 0.04, E.v - 0.2], [E.u + 0.02, L + E.h + 0.16, E.v - 0.2], 0.012, 0xb9a06a);
  }
  return r.jadi();
}
function sajadah() { const r = new Rakit(); r.kotak(0.58, 0.012, 1.12, 0, 0.006, 0, 0x7c2f34); r.kotak(0.5, 0.004, 1.02, 0, 0.0135, 0, 0xc9a45c); r.kotak(0.46, 0.004, 0.98, 0, 0.015, 0, 0x8f3a3c); r.kotak(0.26, 0.004, 0.52, 0, 0.0165, 0.08, 0x2f5a4a); r.tambah(new THREE.CylinderGeometry(0.13, 0.13, 0.004, 20), 0x2f5a4a, [0, 0.0165, 0.34]); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) r.kotak(0.012, 0.004, 0.05, -0.24 + i * 0.06, 0.004, s * 0.58, 0xe6d9b4); return r.jadi(); }
/** Selimut lurik: datar di pinggirnya, menggunung mengikuti badan. Titik nolnya di atas kasur. */
function selimut() {
  const g = new THREE.PlaneGeometry(0.86, 1.2, 18, 16).rotateX(-Math.PI / 2), a = g.attributes.position, c = new Float32Array(a.count * 3), w = new THREE.Color();
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), badan = 1 - halus((Math.abs(x) - 0.13) / 0.22), kaki = 0.62 + 0.38 * halus((0.35 - z) / 0.5); a.setY(i, 0.02 + badan * 0.27 * kaki + Math.sin(x * 19 + z * 7) * 0.008); w.setHex([0x6b3f3a, 0x8a5548, 0xc9a45c, 0x6b3f3a][Math.floor((x + 0.43) / 0.0478) % 4]); w.toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
/** Pendar di dinding dan lantai di dekat lampu tidur: tengahnya hangat, tepinya hitam, ditambahkan ke gambar. */
function pendar() { const g = new THREE.CircleGeometry(1, 28), n = g.attributes.position.count, c = new Float32Array(n * 3); c.set([0.55, 0.34, 0.14]); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }

/** Kiblat menurut mihrab musala, sebagai arah hadap. */
export const KIBLAT = TEMPAT.musala.rot + Math.PI;

export class KamarMbah {
  private sisi = new Map<Sisi, THREE.Mesh>(); readonly akar = new THREE.Group(); private kain: THREE.Mesh; private lurik: THREE.Mesh; private nyala = new THREE.Group(); private kaca: THREE.MeshBasicMaterial; private glow: THREE.MeshBasicMaterial;
  /** Tirainya ditutup, dan lampu tidurnya menyala. Diisi game/malamMbah.ts. */ tutup = false; lampu = false; /** Mbah berbaring di bawah selimutnya. */ berbaring = false;
  private k = 0.3; private terang = 0; private naik = 0.12; private t = 0; private lalu = -1;
  /** `utara` = dinding belakang rumah yang perlu dilubangi. */
  constructor(induk: THREE.Object3D, utara: THREE.Object3D) {
    lubangi(utara); const mat = soft({ vertexColors: true }), g = this.akar; g.position.set(BUDI.x, 0, BUDI.z); g.rotation.y = BUDI.rot;
    for (const s of ['inti', 'utara', 'selatan', 'barat', 'timur', 'langit'] as const) { const m = new THREE.Mesh(rakit(s), mat); m.receiveShadow = true; m.castShadow = s === 'inti'; g.add(m); this.sisi.set(s, m); }
    const alas = new THREE.Mesh(sajadah(), mat); alas.position.set(SAJADAH.u, L, SAJADAH.v); alas.rotation.y = KIBLAT - BUDI.rot; alas.receiveShadow = true;
    this.lurik = new THREE.Mesh(selimut(), soft({ vertexColors: true, side: THREE.DoubleSide })); this.lurik.position.set(DIPAN.u, DIPAN.atas, DIPAN.v + 0.28); this.lurik.castShadow = this.lurik.receiveShadow = true;
    // kelambu tipis di atas, di kepala, dan di sisi dinding; sisi depannya terbuka
    const D = DIPAN, jaring = new THREE.MeshBasicMaterial({ color: 0xf4f1e8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), bidang = (w: number, h: number, u: number, y: number, v: number, rx: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), jaring); m.position.set(u, y, v); m.rotation.set(rx, ry, 0); g.add(m); };
    bidang(D.w - 0.06, D.d - 0.06, D.u, L + 1.655, D.v, -Math.PI / 2, 0); bidang(D.w - 0.06, 0.9, D.u, L + 1.2, D.v - D.d / 2 + 0.04, 0, 0); bidang(D.d - 0.06, 1.15, D.u - D.w / 2 + 0.03, L + 1.07, D.v, 0, Math.PI / 2);
    this.kain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.86, 26, 8), soft({ color: 0xa8584a, side: THREE.DoubleSide })); this.kain.castShadow = this.kain.receiveShadow = true;
    this.kaca = new THREE.MeshBasicMaterial({ color: 0x8a7a60 }); this.glow = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const E = LEMARI, y = L + E.h, tudung = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.11, 16, 1, true), this.kaca); this.kaca.side = THREE.DoubleSide; tudung.position.set(E.u + 0.02, y + 0.2, E.v - 0.2);
    const cahaya = pendar(), tempel = (u: number, h: number, v: number, s: number, rx: number, ry: number) => { const m = new THREE.Mesh(cahaya, this.glow); m.position.set(u, h, v); m.rotation.set(rx, ry, 0); m.scale.setScalar(s); this.nyala.add(m); }; tempel(u1 - 0.012, y + 0.25, E.v - 0.1, 0.95, 0, -Math.PI / 2); tempel(E.u - 0.25, y + 0.2, v0 + 0.012, 0.9, 0, 0); tempel(0.2, L + 0.022, -4.7, 1.1, -Math.PI / 2, 0);
    g.add(alas, this.lurik, this.kain, tudung, this.nyala); g.traverse((o) => { o.layers.set(LAYER); if ((o as THREE.Mesh).isMesh && o.castShadow) o.layers.enable(LAYER_BAYANGAN); }); this.lipat(0); induk.add(g);
  }
  /** Kain tirai dari kusen kanan ke kiri. Yang disibak mengumpul di kanan. */
  private lipat(tiup: number) {
    const a = this.kain.geometry.attributes.position, W = P.u1 - P.u0 - 0.12, rapat = 1 - this.k; this.kain.position.set(P.u1 - 0.06, P.atas - 0.07 - 0.93, P.v);
    for (let i = 0; i < a.count; i++) { const s = (i % 27) / 26, h = Math.floor(i / 27) / 8; a.setX(i, -s * W * (this.k + 0.02) * (1 - 0.12 * rapat * Math.sin(h * Math.PI))); a.setZ(i, Math.sin(s * 34) * (0.012 + rapat * 0.045) + tiup * h * h * Math.sin(this.t * 1.3 + s * 2) * 0.02); }
    a.needsUpdate = true; this.kain.geometry.computeVertexNormals();
  }
  /** `dekat` = ada yang sedang lewat pintunya. Hanya dipanggil selama di dalam rumah. */
  gerak(dt: number, dekat: boolean) {
    this.t += dt; const ke = dekat ? 0.24 : this.tutup ? 1 : 0.3, d = dt * 1.6; if (Math.abs(ke - this.k) > 1e-4 || this.t - this.lalu > 0.06) { this.k += Math.max(-d, Math.min(d, ke - this.k)); this.lalu = this.t; this.lipat(1); }
    this.terang += ((this.lampu ? 1 : 0) - this.terang) * Math.min(1, dt * 3); this.kaca.color.setRGB(0.42 + 0.58 * this.terang, 0.37 + 0.42 * this.terang, 0.3 + 0.1 * this.terang); this.glow.color.setScalar(this.terang); this.nyala.visible = this.terang > 0.02;
    this.naik += ((this.berbaring ? 1 : 0.12) - this.naik) * Math.min(1, dt * 2.2); this.lurik.scale.y = this.naik * (1 + (this.berbaring ? Math.sin(this.t * 1.5) * 0.035 : 0));
  }
  /** Sembunyikan sisi yang menghalangi kamera. Letak kamera `k` dan pemain `p` dalam koordinat rumah. */
  tampil(k: { u: number; v: number }, p: { u: number; v: number }, y: number) {
    const didalam = p.v < v1; this.akar.visible = didalam || k.v > v1 + 0.15; const lihat = (s: Sisi, j: number) => { this.sisi.get(s)!.visible = !didalam || j > 0.15; };
    lihat('barat', k.u - u0); lihat('timur', u1 - k.u); lihat('utara', k.v - v0); lihat('langit', LANGIT - y); this.sisi.get('selatan')!.visible = didalam && k.v < v1 - 0.24; this.kain.visible = !didalam || k.v < v1 || k.v > v1 + 0.5;
  }
}

/** Kamar tambahan dilihat dari luar: tembok, lisplang, dan atap miring di bawah teritis rumah. */
export function tambahanMbah(b: Builder) {
  const a = -1.36, c = 1.08, w = c - a, m = (a + c) / 2, z0 = -5.75, z1 = -3.0, y0 = 2.46, y1 = 2.18, kirim = (g: THREE.BufferGeometry, bahan: string, cat: [number, number, number]) => { const n = g.attributes.position.count, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.set(cat, i * 3); g.setAttribute('color', new THREE.BufferAttribute(q, 3)); g.applyMatrix4(new THREE.Matrix4().makeRotationY(BUDI.rot).setPosition(BUDI.x, 0, BUDI.z)); const d = diTapak(BUDI, m, (z0 + z1) / 2); b.shape(g, bahan, d.x, d.z); };
  // `miring` = tingginya mengikuti atap
  const balok = (bahan: string, W: number, h: number, D: number, x: number, y: number, z: number, cat: [number, number, number], skala: number, miring = 0) => {
    const g = new THREE.BoxGeometry(W, h, D).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; g.translate(x, y + h / 2, z);
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, X / skala, Z / skala); else uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? Z : X) / skala, (Y - y) / skala); if (miring && (miring > 1 || Y > y + h / 2)) p.setY(i, Y + ((Z - z1) / (z0 - z1)) * (y1 - y0)); } g.computeVertexNormals(); kirim(g, bahan, cat);
  };
  balok('semen', w + 0.14, 0.3, z1 - z0 + 0.1, m, 0, (z0 + z1) / 2, [1, 1, 1], 1.4); balok('tembok', w, y0 - 0.3, z1 - z0, m, 0.3, (z0 + z1) / 2, [1, 1, 1], 2.8, 1);
  balok('genteng', w + 0.44, 0.07, z1 - z0 + 0.32, m, y0, (z0 + z1) / 2 - 0.16, [1, 1, 1], 1.6, 2); balok('kayu', w + 0.46, 0.12, 0.035, m, y1 - 0.12, z0 - 0.3, [0.8, 0.7, 0.6], 1.2);
  // jendela papan di timur, sama letaknya dengan yang di dalam
  balok('kayu', 0.05, 0.92, 0.78, c + 0.02, 1.16, -4.15, [0.62, 0.5, 0.42], 1); for (const s of [-1, 1]) balok('kayu', 0.04, 0.8, 0.33, c + 0.05, 1.22, -4.15 + s * 0.17, [0.95, 0.85, 0.75], 0.8);
  b.at(BUDI.x, 0, BUDI.z, BUDI.rot, () => { b.collide(w, z1 - z0, m, (z0 + z1) / 2, 2.4); b.occlude(w - 0.2, z1 - z0 - 0.2, m, (z0 + z1) / 2, 2.1); });
}
