import * as THREE from 'three';
import type { Sepeda } from '../actors/sepeda';
import { rakitSepeda, type Player } from '../actors/player';
import { mainkan } from '../core/audio';
import { soft } from '../core/materials';
import { kulitTitik, pasangKulit } from '../render/kulitBenda';
import { Rakit } from '../core/rakit';
import { gudangTerkunci, mbahDiGudang } from '../game/cerita';
import type { Orang } from '../game/kegiatan/jenis';
import { SEPEDA_FAREL } from '../game/spekSepeda';
import type { GameState } from '../game/state';
import type { Builder } from './builder';
import { KELUAR, LETAK_BETULKAN, PINTU, SEPEDA_DALAM, SEPEDA_LUAR, TUNTUN, dituntun } from './gudangLetak';
import { TEMPAT, walkHeight, type P2 } from './layout';

// Gudang kayu Mbah di belakang rumah, pintunya menghadap ke barat. Sumbu u ke arah rumah, sumbu v ke luar pintu.
const PAPAN = [0x8d7258, 0x7c644d, 0x9a8068, 0x6f5843], G = TEMPAT.gudang, halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
const YAW = G.rot + Math.PI / 2;

/** Bagian yang diam, dipanggil sekali oleh world.ts. Daun pintunya ada di IsiGudang. */
export function gudang(b: Builder) {
  b.at(G.x, 0, G.z, G.rot, () => { b.pakai('kayu', () => {
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) if (s < 0 || Math.abs(i - 5.5) > 2) b.box(0.25, 2, 0.05, -1.43 + i * 0.26, 0.04, s * 1.2, PAPAN[(i * 3 + s + 1) % 4]);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(0.05, 2, 0.26, s * 1.5, 0.04, -1.08 + i * 0.27, PAPAN[(i + s + 1) % 4]);
    b.box(1.2, 0.12, 0.07, 0, 1.95, 1.21, 0x6f523a); for (const s of [-1, 1]) b.box(0.07, 1.95, 0.08, s * 0.56, 0.02, 1.21, 0x6f523a); // kusen
    });
    b.pakai('seng', () => {
    for (let i = 0; i < 6; i++) b.box(0.58, 0.03, 2.95, -1.45 + i * 0.58, 2.1 + (i % 2) * 0.02, 0, [0x9aa0a0, 0xa7694a, 0x8d9596][i % 3], [0.08, 0, 0]);
    });
    b.collide(3.05, 2.5, 0, 0, 2.2);
  });
}

/** Butir debu: yang melayang di dalam gudang, dan yang mengepul sebentar. */
class Debu {
  private readonly n = 110; private a = new Float32Array(this.n * 3); private v = new Float32Array(this.n * 3); private umur = new Float32Array(this.n); readonly m: THREE.Points; private i = 0;
  constructor(induk: THREE.Object3D) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.a, 3)); this.a.fill(-9);
    this.m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe6b8, size: 0.022, transparent: true, opacity: 0.62, depthWrite: false })); this.m.frustumCulled = false; this.m.visible = false; induk.add(this.m);
  }
  kepul(x: number, y: number, z: number, banyak: number, lebar: number) {
    for (let k = 0; k < banyak; k++) { const j = (this.i = (this.i + 1) % this.n), r = Math.random; this.a.set([x + (r() - 0.5) * lebar, y + r() * 0.12, z + (r() - 0.5) * 0.4], j * 3); this.v.set([(r() - 0.5) * 0.7, 0.15 + r() * 0.5, (r() - 0.3) * 0.7], j * 3); this.umur[j] = 2 + r() * 2.4; }
    this.m.visible = true;
  }
  update(dt: number) {
    if (!this.m.visible) return; let ada = false; const { a, v, umur, n } = this, rem = Math.exp(-dt * 1.6);
    for (let j = 0; j < n; j++) { if (umur[j] <= 0) continue; ada = true; if ((umur[j] -= dt) <= 0) { a[j * 3 + 1] = -9; continue; } for (let k = 0; k < 3; k++) { v[j * 3 + k] *= rem; a[j * 3 + k] += v[j * 3 + k] * dt; } a[j * 3] += Math.sin(umur[j] * 2 + j) * 0.03 * dt; a[j * 3 + 1] -= 0.03 * dt; }
    this.m.geometry.attributes.position.needsUpdate = true; this.m.visible = ada;
  }
}

/** Barang lama: dinding gelap, karung, peti, radio rusak, keranjang ayam, dan cangkul. */
function barangLama() {
  const r = new Rakit(), gelap = 0x4a382a; r.kotak(2.9, 0.02, 2.3, 0, 0.03, 0, 0x5d4935); r.kotak(2.9, 1.95, 0.02, 0, 1.03, -1.15, gelap); for (const s of [-1, 1]) { r.kotak(0.02, 1.95, 2.3, s * 1.45, 1.03, 0, gelap); r.kotak(0.88, 1.95, 0.02, s * 1.0, 1.03, 1.15, 0x3d2e22); } r.kotak(2.9, 0.02, 2.3, 0, 2.02, 0, 0x33271d);
  for (const [x, z, a] of [[-1.15, -0.9, 0.2], [-0.72, -0.96, -0.3], [-0.95, -0.92, 0.1]] as const) r.bola(0.25, x, a === 0.1 ? 0.58 : 0.22, z, a === 0.1 ? 0xb39a6c : 0xa58d62, [1, 0.82, 0.72], [0, a, 0]);
  r.kotak(0.5, 0.36, 0.34, 1.12, 0.22, -0.92, 0x7d5b3d, [0, 0.12, 0]); r.kotak(0.4, 0.26, 0.3, 1.08, 0.53, -0.94, 0x8f6a45, [0, -0.2, 0]); r.kotak(0.3, 0.19, 0.13, 1.08, 0.755, -0.94, 0x5a3a26, [0, -0.1, 0]); r.kotak(0.12, 0.12, 0.01, 1.01, 0.76, -0.87, 0xc9ab7a, [0, -0.1, 0]);
  r.ruas([1.36, 0.05, 0.35], [1.4, 1.5, 0.12], 0.018, 0x8a6646); r.kotak(0.17, 0.03, 0.22, 1.35, 0.1, 0.44, 0x6b7175, [0.5, 0, 0]); // cangkul
  r.tambah(new THREE.TorusGeometry(0.24, 0.045, 7, 20), 0x2f2c2a, [-1.36, 0.32, 0.5], [0, Math.PI / 2, 0.15]); r.tambah(new THREE.TorusGeometry(0.24, 0.045, 7, 20), 0x35312e, [-1.28, 0.32, 0.62], [0, Math.PI / 2 - 0.2, 0.1]);
  r.kotak(1.1, 0.03, 0.24, -0.85, 1.42, -1.02, 0x7d5b3d); for (const [x, h, w] of [[-1.25, 0.2, 0x6f8a78], [-1.02, 0.14, 0xa7694a], [-0.8, 0.24, 0x7c7f86], [-0.55, 0.16, 0xb08a4a]] as const) r.tambah(new THREE.CylinderGeometry(0.07, 0.075, h, 10), w, [x, 1.435 + h / 2, -1.02]);
  return r.jadi();
}
/** Pita cahaya dari pintu yang terbuka, jatuh ke lantai gudang. */
function sorotan() {
  const g = new THREE.BufferGeometry(), a = [[-0.5, 0.05, 1.15], [0.5, 0.05, 1.15], [0.72, 0.045, -1.1], [-0.72, 0.045, -1.1], [-0.5, 1.9, 1.15], [0.5, 1.9, 1.15], [-0.5, 0.05, 1.15], [0.5, 0.05, 1.15], [0.72, 0.045, -1.1], [-0.72, 0.045, -1.1]], t = [0, 1, 2, 0, 2, 3, 4, 6, 9, 5, 8, 7], w = [0.2, 0.2, 0.02, 0.02, 0, 0, 0.035, 0.035, 0, 0]; // bidang sampingnya tipis dan pudar di tepi, supaya tidak menutup muka orang
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(w.flatMap((k) => [k, k * 0.86, k * 0.6]), 3)); g.setIndex(t);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
}
const KAIN = { w: 1.62, d: 1.5, nu: 26, nv: 20, lama: 1.1 };

/** Debu di sepeda sesudah dilap, dan lama mengelapnya (detik). */
const BERSIH = 0.1, LAP = 3;
/** Urut: gembok, pintu, kain, sepeda dituntun keluar, dilap, lalu ditepuk, diserahkan ke Farel, dituntun di depan rumah, dan sampai di gang. */
export type AcaraGudang = 'gudangKunci' | 'gudangBuka' | 'gudangKain' | 'gudangKeluar' | 'gudangLap' | 'gudangTepuk' | 'gudangSerah' | 'gudangTuntun' | 'gudangStandar' | 'gudangTiba' | /** Pagi hari 5: kainnya dipasang lagi, pintunya ditutup, lalu digembok. */ 'gudangTutupKain' | 'gudangTutup' | 'gudangGembok';
/** Yang berubah menurut cerita: pintu, isi gudang, kain penutup, dan sepeda Bapak sebelum jadi milik Farel. `update` dipanggil tiap frame. */
export class IsiGudang {
  private g = new THREE.Group(); private pintu = new THREE.Group(); private gembok: THREE.Mesh; private dalam = new THREE.Group(); private kain: THREE.Mesh | null = null; private debu: Debu; private sinar: THREE.Mesh;
  private buka = 0; private bukaKe = 0; private seret = 0; private tarik = -1; /** Detik sejak kainnya mulai dipasang lagi; -1 = tidak. */ private pasang = -1; private langkah = ''; private putaran = 0; private tuntun = false; /** 1 = standarnya sedang diturunkan. */ private standar = 0; /** Detik sejak sepedanya mulai dituntun keluar dan mulai dilap; -1 = tidak. */ private keluar = -1; private lap = -1; private mbah: Orang | null = null; private bahan: THREE.MeshToonMaterial[] = [];
  /** Dirakit saat pertama kali pintunya dibuka. */ private _sepeda: Sepeda | null = null;
  constructor(readonly scene: THREE.Scene, private farel: Player) {
    this.g.position.set(G.x, 0, G.z); this.g.rotation.y = G.rot; scene.add(this.g); const mat = soft({ vertexColors: true }), r = new Rakit(), q = new Rakit();
    for (let i = 0; i < 4; i++) r.kotak(0.25, PINTU.h, 0.045, -0.13 - i * 0.26, 0.05 + PINTU.h / 2, 0, i % 2 ? 0x6f523a : 0x78593f); for (const y of [0.4, 1.55]) r.kotak(0.98, 0.1, 0.03, -PINTU.w / 2, y, -0.035, 0x5d4430); r.kotak(0.1, 0.05, 0.03, -0.92, 0.98, 0.035, 0x7d828a);
    q.kotak(0.085, 0.09, 0.04, 0, -0.03, 0, 0xb8a04a); q.tambah(new THREE.TorusGeometry(0.028, 0.008, 6, 12, Math.PI), 0x9aa0a4, [0, 0.015, 0]);
    const papanPintu = r.jadi(); papanPintu.setAttribute('kulit', kulitTitik(papanPintu, 'kayu', new THREE.Vector3(1, 1, 1), 0.3)); const daun = new THREE.Mesh(papanPintu, pasangKulit(soft({ vertexColors: true }))); this.gembok = new THREE.Mesh(q.jadi(), mat); this.gembok.position.set(-0.92, 0.93, 0.07); for (const m of [daun, this.gembok]) m.castShadow = m.receiveShadow = true;
    this.pintu.position.set(PINTU.u, 0, PINTU.v); this.pintu.add(daun, this.gembok); this.g.add(this.pintu, this.dalam); this.sinar = sorotan(); this.debu = new Debu(this.dalam); this.dalam.add(this.sinar); this.dalam.visible = false;
  }
  /** Sepeda yang masih berdebu. */
  get sepeda(): Sepeda {
    if (this._sepeda) return this._sepeda; const b = (this._sepeda = rakitSepeda(SEPEDA_FAREL) as Sepeda); this.scene.add(b.root); b.parkir(); b.kempiskan(1); b.bengkel(0, 1);
    // bahannya disalin supaya bisa berdebu sendiri
    const salin = new Map<THREE.Material, THREE.MeshToonMaterial>(); b.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.material as THREE.MeshToonMaterial; if (!salin.has(a)) salin.set(a, a.clone()); m.material = salin.get(a)!; }); this.bahan = [...salin.values()]; this.berdebu(1); return b;
  }
  /** 1 = berdebu tebal, 0 = bersih. */
  berdebu(k: number) { for (const m of this.bahan) { m.color.setRGB(1 - 0.36 * k, 1 - 0.4 * k, 1 - 0.46 * k); m.emissive.setRGB(0.1 * k, 0.085 * k, 0.06 * k); } }
  /** Rodanya diputar sekali, lalu melambat sendiri (radian per detik). */
  putar(v: number) { this.putaran = v; }
  /** Roda belakangnya diangkat dari tanah (1) atau diturunkan (0), supaya bisa berputar. */
  angkat(k: number) { this.naikKe = k; } private naikKe = 0; private naik = 0;
  kepul(p: THREE.Vector3, banyak = 26) { const v = this.g.worldToLocal(p.clone()); this.debu.kepul(v.x, v.y, v.z, banyak, 0.35); this.dalam.visible = true; }
  private taruhSepeda(di: P2 | null) { if (!di) { if (this._sepeda) this._sepeda.root.visible = false; return; } const b = this.sepeda; b.root.visible = true; b.root.position.set(di.x, walkHeight(di.x, di.z) + (di === SEPEDA_DALAM ? 0.03 : 0), di.z); b.root.rotation.y = YAW; b.root.rotation.x = 0; b.root.rotation.z = -0.13; this.naikKe = this.naik = 0; }
  private isiDalam() { if (this.kain) return; const m = new THREE.Mesh(barangLama(), soft({ vertexColors: true })); m.receiveShadow = true; const g = new THREE.PlaneGeometry(KAIN.w, KAIN.d, KAIN.nu, KAIN.nv).rotateX(-Math.PI / 2); this.kain = new THREE.Mesh(g, soft({ color: 0x9a9280, side: THREE.DoubleSide })); this.kain.castShadow = this.kain.receiveShadow = true; this.dalam.add(m, this.kain); this.lipat(0); }
  /** Kain di atas sepeda (0), melorot ke sisi rumah sambil ditarik, sampai jadi gundukan di lantai (1). */
  private lipat(t: number) {
    const a = this.kain!.geometry.attributes.position, kolom = KAIN.nu + 1; this.kain!.position.set(0.02, 0.05, -0.42);
    for (let i = 0; i < a.count; i++) {
      const u = ((i % kolom) / KAIN.nu - 0.5) * KAIN.w, d = (Math.floor(i / kolom) / KAIN.nv - 0.5) * KAIN.d, e = halus(t * 1.7 - 0.7 * (0.5 - u / KAIN.w)); // ujung yang dipegang bergerak lebih dulu
      const punggung = 0.64 + 0.24 * halus((u + 0.2) / 0.22) - 0.22 * halus((-u - 0.66) / 0.2) - 0.16 * halus((u - 0.34) / 0.2) - 0.24 * halus((u - 0.7) / 0.15), tepi = Math.abs(d), kerut = Math.sin(u * 17 + d * 6) * 0.012 + Math.sin(d * 21 - u * 9) * 0.01;
      const y = tepi < 0.2 ? punggung - tepi * 0.1 : Math.max(0.02, punggung - 0.02 - (tepi - 0.2) * 1.95), x = u, z = Math.sign(d) * Math.min(tepi, 0.2 + (tepi - 0.2) * 0.3);
      const gx = 1.02 + u * 0.24, gz = 0.12 + d * 0.32, gy = 0.05 + 0.13 * Math.max(0, 1 - (u / 0.8) ** 2 - (d / 0.75) ** 2) + kerut * 2.4 + 0.03; a.setXYZ(i, x + (gx - x) * e, y + (gy - y) * e + kerut + Math.sin(e * Math.PI) * 0.26, z + (gz - z) * e);
    }
    a.needsUpdate = true; this.kain!.geometry.computeVertexNormals();
  }
  private pintuKe(k: number, langsung: boolean) { this.bukaKe = k; if (langsung) this.buka = k; }
  /** Kejadian di adegan hari 5. `langsung` = adegannya dilewati, jadi hanya hasil akhirnya. */
  acara(n: AcaraGudang, langsung: boolean, mbah: Orang) {
    const p = this.farel, pindah = (q: P2, ke: P2) => { p.teleport(q.x, q.z); p.yaw = Math.atan2(ke.x - q.x, ke.z - q.z); };
    if (n === 'gudangKunci') { this.gembok.visible = false; if (!langsung) { mainkan('klik', { vol: 0.6, laju: 0.8 }); mainkan('koin', { vol: 0.12, laju: 0.7 }); } }
    if (n === 'gudangBuka') { this.gembok.visible = false; this.isiDalam(); this.taruhSepeda(SEPEDA_DALAM); this.pintuKe(1, langsung); if (!langsung) for (let i = 0; i < 3; i++) this.debu.kepul((i - 1) * 0.7, 0.9, -0.1, 24, 1); }
    if (n === 'gudangKain') { this.tarik = langsung ? KAIN.lama : 0; if (langsung) this.lipat(1); else { mainkan('langkah_rumput_jalan', { vol: 0.8, laju: 0.6 }); this.debu.kepul(0, 0.7, -0.4, 60, 1.4); } }
    if (n === 'gudangTutupKain') { if (langsung) { this.lipat(0); this.tarik = this.pasang = -1; } else { this.pasang = 0; mainkan('langkah_rumput_jalan', { vol: 0.7, laju: 0.65 }); } }
    if (n === 'gudangTutup') this.pintuKe(0, langsung);
    if (n === 'gudangGembok') { this.pintuKe(0, langsung); this.gembok.visible = true; if (!langsung) mainkan('klik', { vol: 0.6, laju: 0.7 }); }
    if (n === 'gudangKeluar') { this.mbah = mbah; if (langsung) { this.taruhSepeda(SEPEDA_LUAR); this.berdebu(BERSIH); Object.assign(mbah, LETAK_BETULKAN.mbah); } else this.keluar = 0; }
    if (n === 'gudangLap') { this.sampaiLuar(); if (langsung) this.berdebu(BERSIH); else this.lap = 0; }
    if (n === 'gudangTepuk' && !langsung) { this.angkat(0); mainkan('tendang', { vol: 0.25, laju: 1.5 }); }
    // mulai di sini sepedanya milik Farel. Ia berdiri di sisi kanannya, jadi letaknya tidak berubah
    if (n === 'gudangStandar') this.standar = 1; if (n === 'gudangSerah' || n === 'gudangTuntun') this.standar = 0;
    if (n === 'gudangSerah') { this.taruhSepeda(null); if (!langsung) p.parkBike(SEPEDA_LUAR.x, SEPEDA_LUAR.z, YAW); this.tuntun = !langsung; }
    if (n === 'gudangTuntun') { this.taruhSepeda(null); this.tuntun = !langsung; if (!langsung) pindah(TUNTUN.dari, TUNTUN.lewat[0]); }
    if (n === 'gudangTiba') { const di = p.milik.root.position, K = TUNTUN.parkir; /* kalimatnya dilewati cepat: sepedanya belum sampai, jangan tertinggal di halaman */ if (this.tuntun && Math.hypot(di.x - K.x, di.z - K.z) < 0.5 && Math.sin(p.yaw) > 0.97) p.parkBike(di.x, di.z, p.yaw); else p.parkBike(K.x, K.z, TUNTUN.yaw); this.tuntun = false; }
  }
  /** Sepedanya sudah berdiri di depan gudang. */
  private sampaiLuar() { if (this.keluar < 0) return; this.keluar = -1; this.taruhSepeda(SEPEDA_LUAR); this.sepeda.root.rotation.z = -0.13; if (this.mbah) Object.assign(this.mbah, { ke: undefined }); }
  /** Sesudah dimuat ulang atau pindah langkah: keadaannya langsung cocok dengan ceritanya. */
  private cocokkan(s: GameState) {
    const dijual = s.misi.utangYanto === 'pagiGudang', buka = mbahDiGudang(s) && !dijual && s.misi.utangYanto !== 'keGudang', kunci = gudangTerkunci(s) || s.misi.utangYanto === 'keGudang'; this.gembok.visible = kunci; this.tuntun = false; this.keluar = this.lap = this.pasang = -1;
    if (dijual) { this.isiDalam(); this.pintuKe(1, true); this.tarik = KAIN.lama; this.lipat(1); this.taruhSepeda(SEPEDA_DALAM); this.berdebu(0.8); }
    else if (buka) { this.isiDalam(); this.pintuKe(1, true); this.tarik = KAIN.lama; this.lipat(1); this.taruhSepeda(SEPEDA_LUAR); const jadi = s.misi.utangYanto === 'punyaKamu', b = this.sepeda; b.kempiskan(jadi ? 0 : 1); b.bengkel(0, jadi ? 0 : 1); this.berdebu(jadi ? 0 : BERSIH); if (jadi) { this.naik = this.naikKe = 1; this.putaran = 12; } }
    else { this.pintuKe(0, !this.dalam.visible); this.tarik = -1; if (this._sepeda && kunci) this.berdebu(1); if (this.kain && kunci) this.lipat(0); this.taruhSepeda(null); }
  }
  private lalu: GameState | null = null;
  update(dt: number, s: GameState) {
    const l = `${gudangTerkunci(s)}${s.misi.utangYanto ?? ''}`; if (l !== this.langkah || this.lalu !== s) { this.langkah = l; this.lalu = s; this.cocokkan(s); }
    if (this.buka !== this.bukaKe) {
      const d = dt / PINTU.lama; this.buka += Math.max(-d, Math.min(d, this.bukaKe - this.buka)); // pintunya seret: tersendat dua kali di tanah
      if ((this.seret -= dt) < 0) { this.seret = 0.34 + Math.random() * 0.16; mainkan('langkah_tanah_jalan', { vol: 0.5, laju: 0.55, pos: this.pintu.getWorldPosition(new THREE.Vector3()), ref: 3 }); }
    }
    const t = this.buka, e = halus(t) + Math.sin(t * Math.PI * 5) * 0.012 * Math.sin(t * Math.PI); this.pintu.rotation.y = PINTU.buka * e; this.dalam.visible = this.buka > 0.002 || this.debu.m.visible;
    (this.sinar.material as THREE.MeshBasicMaterial).opacity = halus(t); if (this.tarik >= 0 && this.tarik < KAIN.lama) { this.tarik += dt; this.lipat(Math.min(1, this.tarik / KAIN.lama)); } if (this.pasang >= 0) { this.pasang += dt; this.lipat(Math.max(0, 1 - this.pasang / KAIN.lama)); if (this.pasang >= KAIN.lama) this.tarik = this.pasang = -1; } this.debu.update(dt);
    if (this.keluar >= 0) {
      const b = this.sepeda, r = b.root, t = (this.keluar = Math.min(KELUAR.lama, this.keluar + dt)), q = dituntun(t), d = Math.hypot(q.x - r.position.x, q.z - r.position.z), e = halus(t / 0.5) * (1 - halus((t - KELUAR.lama + 0.5) / 0.5));
      r.position.set(q.x, walkHeight(q.x, q.z) + 0.03 * (1 - halus((t - 2.4) / 0.8)), q.z); r.rotation.y = q.yaw; r.rotation.z = -0.13 * (1 - e); if (t > KELUAR.putar) { b.gulir(d); b.kempiskan(1); } else b.gulir(dt * 0.4);
      if ((this.seret -= dt) < 0) { this.seret = 0.45; mainkan('langkah_tanah_jalan', { vol: 0.35, laju: 0.6, pos: r.position, ref: 3 }); }
      const m = this.mbah; if (m) { const ke = dituntun(Math.min(KELUAR.lama, t + 0.22)).mbah; Object.assign(m, { ke: { x: ke.x, z: ke.z }, laju: 1.25 }); } if (t >= KELUAR.lama) this.sampaiLuar();
    }
    if (this.lap >= 0) { const lalu = this.lap; this.lap = Math.min(LAP, this.lap + dt); this.berdebu(1 - (1 - BERSIH) * (this.lap / LAP)); if (Math.floor(lalu / 0.6) !== Math.floor(this.lap / 0.6)) { this.kepul(this.sepeda.root.localToWorld(new THREE.Vector3(-0.05, 0.6, -0.3 + this.lap * 0.18)), 16); mainkan('langkah_rumput_jalan', { vol: 0.35, laju: 1.3 }); } if (this.lap >= LAP) this.lap = -1; }
    if (this.putaran && this._sepeda) { this._sepeda.bengkel(0, 0, this.putaran * dt); this.putaran *= Math.exp(-dt * 0.35); if (this.putaran < 0.2) this.putaran = 0; }
    if (this.naik !== this.naikKe && this._sepeda) { const q = dt * 3; this.naik += Math.max(-q, Math.min(q, this.naikKe - this.naik)); const a = 0.075 * halus(this.naik), r = this._sepeda.root; r.rotation.x = a; r.position.y = walkHeight(r.position.x, r.position.z) + 0.46 * Math.sin(a); }
    const p = this.farel; if (this.tuntun) { const c = Math.cos(p.yaw), n = Math.sin(p.yaw), x = p.pos.x + c * 0.33 + n * 0.02, z = p.pos.z - n * 0.33 + c * 0.02, r = p.milik.root, d = Math.hypot(x - r.position.x, z - r.position.z); p.tuntunBike(dt, x, z, p.yaw, d < 1 ? d : 0, this.standar); }
  }
}
