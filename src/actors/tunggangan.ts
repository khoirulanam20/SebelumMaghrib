import * as THREE from 'three';
import { buatVersi, pasangVersi } from '../render/versi';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Loop } from '../core/audio';
import { soft } from '../core/materials';
import { Rakit, type Cat } from '../core/rakit';
import { MOTOR } from './bentukKendaraan';
import type { Dudukan } from './rig';
import type { Gowes } from './sepeda';
import { Kendaraan, kendaraanParkir } from './vehicles';

// Semua yang bisa dinaiki Farel. Sepeda ada di sepeda.ts; di sini becak dan motor, yang berat: tidak bisa roboh, dan tidak bisa masuk selokan atau air.
// Ukuran dalam meter, depan = +z, kiri = +x.

/** Sifat gerak satu tunggangan, dipakai player.ts. */
export interface Fisik {
  /** Letak roda depan dan belakang, dan separuh jarak roda depan kalau ada dua. */
  depan: number; belakang: number; sela: number;
  /** Laju biasa dan laju tombol lari (m/detik). */
  laju: [number, number];
  /** Seberapa cepat lajunya bertambah, direm, dan meluncur berhenti. */
  gas: [number, number, number];
  /** Sudut setang terjauh, gaya samping terbesar di tikungan, dan laju putar saat hampir berhenti (digeser dengan kaki). */
  setir: number; genggam: number; geser: number;
  /** Seberapa miring di tikungan; 0 = tidak bisa miring. */
  miring: number;
  /** Lingkaran tabrakan saat dinaiki: [maju, jari-jari]. */
  badan: [number, number][];
  /** Kotak padat saat diparkir: [separuh lebar, z belakang, z depan]. Kosong = sepeda, yang tipis dan bisa roboh. */
  kotak: [number, number, number][];
  berat: boolean;
  /** Tempat berdiri sebelum naik (jarak dari tengah dan majunya), dan jaraknya saat turun seketika. */
  berdiri: number; zNaik: number; turunSeketika: number;
  /** Hanya sepeda: jari-jari roda, sudut saat tergeletak, dan tinggi setangnya (m). */ jari?: number; rebah?: number; tinggi?: number;
  /** Hanya sepeda, menurut speknya (game/spekSepeda.ts): kuatnya rem, cepatnya setang menurut, beratnya menanjak, goyangan di tanah kasar, dan laju yang hilang di lubang. */
  rem?: number; sigap?: number; tanjak?: number; goyah?: number; hentak?: number;
}

export interface Tunggangan {
  readonly jenis: 'sepeda' | 'becak' | 'motor'; readonly gaya: { nama: string }; readonly fisik: Fisik;
  root: THREE.Group; /** Acuan letak `dudukan`: ikut ayunan badan kendaraannya. */ readonly acuan: THREE.Object3D; readonly dudukan: Dudukan;
  turun: number; roboh: -1 | 0 | 1; batas: number; goyah: number; geser: THREE.Vector3; cemplung: { x: number; z: number; yaw: number } | null; readonly tidur: number;
  parkir(): void; naik(): void; update(dt: number, k: Gowes): void;
  lompat(u: number, s: 1 | -1, setir: number, tanah: (x: number, z: number) => number, dt: number): void; /** Motor yang tergeletak berdiri lagi. */ tegakkan?(): void;
  jatuhkan(s: 1 | -1, batas?: number, dorong?: number, langsung?: boolean): void; diamkan(dt: number): number;
  berdirikan(u: number, jauh: number, tanah: (x: number, z: number) => number, tarik?: number): number;
}

type V3 = [number, number, number];
const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), campur = THREE.MathUtils.lerp, SISI = ['L', 'R'] as const;
const lembut = (u: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (u - a) / (b - a))); return t * t * (3 - 2 * t); }, dekati = (v: number, ke: number, r: number, dt: number) => v + (ke - v) * (1 - Math.exp(-dt * r));

/** Bagian yang sama untuk becak dan motor. */
abstract class Berat {
  readonly root = new THREE.Group(); turun = 1; roboh: -1 | 0 | 1 = 0; batas = 0; goyah = 0; geser = v3(); cemplung = null; readonly tidur = 0; abstract readonly fisik: Fisik;
  readonly dudukan: Dudukan = { pinggul: v3(), condong: 0, tegak: 0, goyang: 0, tengok: 0, telapak: { L: v3(), R: v3() }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: v3(), R: v3() }, kepal: 1 };
  constructor() { this.root.rotation.order = 'YXZ'; }
  jatuhkan(_s: 1 | -1) { /* terlalu berat untuk roboh */ }
  diamkan(_dt: number) { return 0; }
  berdirikan() { return 0; }
  /** Keadaan di tengah naik atau turun (u = 0 berdiri di samping, 1 = duduk). Mengisi `dudukan` seperti orang yang sudah duduk. */
  protected abstract siap(u: number, setir: number, dt: number): void;
  /** Naik (u 0 ke 1) atau turun dari sisi `s`: kaki yang dekat dulu di pijakan, badan terangkat, lalu kaki satunya diayun lewat belakang sadel. */
  lompat(u: number, s: 1 | -1, setir: number, tanah: (x: number, z: number) => number, dt: number) {
    this.siap(u, setir, dt); const d = this.dudukan, z = this.root.rotation.z, X = this.fisik.berdiri, Z = this.fisik.zNaik, luar = s > 0 ? 'L' : 'R', dalam = s > 0 ? 'R' : 'L', H = d.pinggul.y, D = d.pinggul.z;
    const bumi = (x: number, zz: number, naik = 0) => { const y = tanah(x, zz) + naik; return v3(x * Math.cos(z) + y * Math.sin(z), y * Math.cos(z) - x * Math.sin(z), zz); };
    const a = lembut(u, 0.04, 0.34), g = lembut(u, 0.2, 0.82), b = lembut(u, 0.3, 0.92), puncak = Math.sin(PI * lembut(u, 0.08, 0.95));
    d.telapak[luar].lerpVectors(bumi(s * (X + 0.07), Z + 0.03), d.telapak[luar].clone(), a); d.telapak[luar].y += 0.1 * Math.sin(PI * a);
    d.telapak[dalam].copy(new THREE.CatmullRomCurve3([bumi(s * (X - 0.07), Z - 0.02), v3(s * 0.26, H - 0.3, D - 0.16), v3(s * 0.16, H - 0.02, D - 0.27), v3(-s * 0.03, H + 0.05, D - 0.28), v3(-s * 0.2, H - 0.12, D - 0.1), d.telapak[dalam].clone()]).getPoint(b));
    d.jinjit[luar] = d.jinjit[luar] * a + 0.3 * Math.sin(PI * a); d.jinjit[dalam] = d.jinjit[dalam] * b + 0.7 * Math.sin(PI * b); d.datar[luar] = campur(-z, d.datar[luar], a); d.datar[dalam] = campur(-z, d.datar[dalam], b);
    d.pinggul.lerpVectors(bumi(s * X, Z - 0.03, 0.405), d.pinggul.clone(), g); d.pinggul.y += 0.07 * Math.sin(PI * g);
    d.condong += 0.28 * puncak + 0.05 * (1 - g); d.goyang = -s * 0.26 * puncak; d.tegak = campur(-z, d.tegak, g);
    d.pegang[dalam].lerpVectors(d.pegang[luar].clone().multiply(v3(0.35, 1, 1)), d.pegang[dalam].clone(), lembut(u, 0.35, 0.75));
  }
}

// ---------- becak ----------
/** Roda, engkol, sadel, dan setang. Semuanya lebih rendah daripada becak dewasa, supaya kaki dan tangan Farel sampai. */
const RODA = 0.33, DEPAN = { x: 0.5, z: 0.42 }, BELAKANG = -1.12, ENGKOL = { y: 0.445, z: -0.54 }, LENGAN = 0.07, SADEL = { y: 0.69, z: -0.72 }, SETANG = { x: 0.24, y: 0.985, z: -0.42 };
const KROM = 0xc4cad0, BESI = 0x3a3e44, KARET = 0x26262a;
export const CAT_BECAK = [[0x2f6fb0, 0xf2c23c], [0xb8332c, 0xf4e3b0], [0x2f7d56, 0xf0b63a]] as const;
/** Cat yang menggelap ke bawah dan berdebu di dekat tanah. */
const cat = (w: number): Cat => { const a = new THREE.Color(w), debu = new THREE.Color(0xa58a66); return (x, y, z, c) => { c.copy(a).multiplyScalar(0.88 + 0.12 * Math.min(1, y)).lerp(debu, 0.42 * (1 - THREE.MathUtils.smoothstep(y + 0.04 * Math.sin(x * 9 + z * 7), 0.22, 0.6))); }; };
const pipa = (r: Rakit, titik: V3[], tebal: number, warna: Cat, n = 14) => r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((p) => v3(...p))), n, tebal, 7), warna);
function rodaBecak() {
  const r = new Rakit(); r.tambah(new THREE.TorusGeometry(RODA - 0.026, 0.026, 7, 26), KARET, [0, 0, 0], [0, PI / 2, 0]); r.tambah(new THREE.TorusGeometry(RODA - 0.06, 0.012, 5, 26), KROM, [0, 0, 0], [0, PI / 2, 0], [1, 1, 1.5]);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, b = a + (i % 2 ? 0.3 : -0.3), x = i % 2 ? 0.026 : -0.026; r.ruas([x, Math.cos(a) * 0.024, Math.sin(a) * 0.024], [0, Math.cos(b) * (RODA - 0.062), Math.sin(b) * (RODA - 0.062)], 0.003, KROM, 3); }
  r.tambah(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 10), BESI, [0, 0, 0], [0, 0, PI / 2]); r.kotak(0.012, 0.05, 0.026, 0, 0.15, 0, 0xf2a63a); return r.jadi();
}
/** Rangka belakang yang tetap lurus: pipa utama, sadel, garpu roda belakang, spatbor, dan rantai. */
function rangkaBecak(utama: number, aksen: number) {
  const r = new Rakit(), c = cat(utama);
  r.tambah(new THREE.CylinderGeometry(0.034, 0.034, 0.17, 12), c, [0, 0.42, 0]); pipa(r, [[0, 0.4, 0], [0, 0.37, -0.22], [0, 0.4, -0.42], [0, ENGKOL.y, ENGKOL.z]], 0.028, c); r.ruas([0, ENGKOL.y, ENGKOL.z], [0, 0.6, -0.665], 0.023, c, 9); r.ruas([0, 0.6, -0.665], [0, 0.655, -0.7], 0.014, KROM, 8);
  pipa(r, [[0, 0.47, 0], [0, 0.52, -0.24], [0, 0.565, -0.46], [0, 0.575, -0.65]], 0.019, cat(aksen));
  for (const s of [1, -1]) { pipa(r, [[s * 0.022, ENGKOL.y, -0.57], [s * 0.05, 0.4, -0.75], [s * 0.056, RODA, BELAKANG]], 0.013, c, 9); pipa(r, [[s * 0.016, 0.575, -0.66], [s * 0.05, 0.53, -0.82], [s * 0.056, RODA, BELAKANG]], 0.012, c, 9); r.tambah(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8), KROM, [s * 0.072, RODA, BELAKANG], [0, 0, PI / 2]); }
  const luar: [number, number][] = [], dalam: [number, number][] = []; for (let i = 0; i <= 14; i++) { const a = 0.25 + (i / 14) * 2.95; luar.push([BELAKANG + Math.cos(a) * 0.372, RODA + Math.sin(a) * 0.372]); dalam.unshift([BELAKANG + Math.cos(a) * 0.36, RODA + Math.sin(a) * 0.36]); } r.papan([...luar, ...dalam], 0.085, c, { tumpul: 0.004 });
  r.bola(0.026, 0, 0.43, -1.485, 0xc8322a, [1.1, 1, 0.5]); r.kotak(0.1, 0.13, 0.012, 0, 0.255, -1.488, KARET, [0.1, 0, 0]);
  // sadel berper
  r.tambah(new THREE.SphereGeometry(0.12, 16, 9), 0x3a2a22, [0, SADEL.y - 0.002, SADEL.z - 0.03], [0.04, 0, 0], [0.92, 0.3, 0.86]); r.tambah(new THREE.SphereGeometry(0.075, 12, 8), 0x3a2a22, [0, SADEL.y - 0.004, SADEL.z + 0.075], [0.08, 0, 0], [0.62, 0.36, 1.35]);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) r.tambah(new THREE.TorusGeometry(0.018, 0.005, 5, 10), KROM, [s * 0.055, SADEL.y - 0.04 - i * 0.012, SADEL.z - 0.07], [PI / 2, 0, 0]);
  // rantai panjang ke roda belakang, dan gir kecilnya
  r.ruas([-0.062, ENGKOL.y + 0.078, ENGKOL.z], [-0.062, RODA + 0.032, BELAKANG], 0.006, BESI, 5); r.ruas([-0.062, ENGKOL.y - 0.078, ENGKOL.z], [-0.062, RODA - 0.032, BELAKANG], 0.006, BESI, 5); r.tambah(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14), KROM, [-0.062, RODA, BELAKANG], [0, 0, PI / 2]); r.tambah(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 12), BESI, [0, ENGKOL.y, ENGKOL.z], [0, 0, PI / 2]);
  return r.jadi();
}
/** Kursi penumpang, tudung, dan setang: seluruhnya berputar di leher becak bersama kedua roda depan. */
function kabinBecak(utama: number, aksen: number) {
  const r = new Rakit(), c = cat(utama), k = cat(aksen), jok = 0x7d2b26;
  for (const s of [1, -1]) {
    // dinding samping: sandaran tinggi di belakang, melandai ke depan
    r.papan([[-0.12, 0.42], [0.62, 0.34], [0.9, 0.3], [0.93, 0.36], [0.68, 0.5], [0.6, 0.72], [0.42, 0.78], [0.12, 0.84], [-0.1, 1.0], [-0.16, 0.98]], 0.035, c, { x: s * 0.4, tumpul: 0.012 });
    r.papan([[0.0, 0.5], [0.52, 0.45], [0.48, 0.64], [0.08, 0.71]], 0.008, k, { x: s * 0.422, tumpul: 0.003 }); r.papan([[0.13, 0.535], [0.38, 0.51], [0.35, 0.6], [0.16, 0.635]], 0.008, c, { x: s * 0.427, tumpul: 0.003 });
    pipa(r, [[s * 0.4, 1.0, -0.13], [s * 0.4, 0.86, 0.12], [s * 0.4, 0.8, 0.42], [s * 0.4, 0.73, 0.61]], 0.018, KROM, 12);
    const luar: [number, number][] = [], dalam: [number, number][] = []; for (let i = 0; i <= 12; i++) { const a = -0.1 + (i / 12) * 3.1; luar.push([DEPAN.z + Math.cos(a) * 0.378, RODA + Math.sin(a) * 0.378]); dalam.unshift([DEPAN.z + Math.cos(a) * 0.364, RODA + Math.sin(a) * 0.364]); } r.papan([...luar, ...dalam], 0.11, k, { x: s * DEPAN.x, tumpul: 0.005 });
    // tiang tudung
    r.ruas([s * 0.4, 0.98, -0.12], [s * 0.41, 1.44, -0.1], 0.012, BESI, 6); r.ruas([s * 0.4, 0.76, 0.5], [s * 0.41, 1.42, 0.66], 0.012, BESI, 6);
    r.bola(0.045, s * 0.31, 0.44, 0.93, 0xfbf0cc, [1, 1, 0.6]); r.tambah(new THREE.TorusGeometry(0.045, 0.009, 6, 14), KROM, [s * 0.31, 0.44, 0.94]);
    // setang belakang: keluar dari sandaran, melengkung ke pegangan
    pipa(r, [[s * 0.3, 0.86, -0.13], [s * 0.33, 0.93, -0.22], [s * 0.32, SETANG.y, -0.33], [s * SETANG.x, SETANG.y, SETANG.z]], 0.013, KROM, 12); r.ruas([s * 0.285, SETANG.y, SETANG.z + 0.02], [s * 0.19, SETANG.y, SETANG.z - 0.002], 0.019, KARET, 8);
  }
  r.ruas([-0.19, SETANG.y, SETANG.z], [0.19, SETANG.y, SETANG.z], 0.012, KROM, 7); r.bola(0.03, 0.12, SETANG.y + 0.03, SETANG.z, KROM, [1, 0.8, 1]);
  r.papan([[-0.14, 0.44], [-0.1, 0.44], [-0.115, 1.02], [-0.155, 1.0]], 0.8, c, { tumpul: 0.01 }); r.kotak(0.52, 0.2, 0.008, 0, 0.76, -0.153, k, [0.03, 0, 0]); r.kotak(0.44, 0.13, 0.008, 0, 0.76, -0.158, c, [0.03, 0, 0]);
  r.papan([[-0.11, 0.36], [0.6, 0.3], [0.94, 0.27], [0.95, 0.3], [0.6, 0.345], [-0.11, 0.42]], 0.8, c, { tumpul: 0.008 }); r.papan([[0.9, 0.28], [0.955, 0.28], [0.975, 0.5], [0.94, 0.5]], 0.76, k, { tumpul: 0.01 });
  // jok dan sandaran berbantal
  r.papan([[-0.08, 0.5], [0.44, 0.47], [0.49, 0.52], [0.47, 0.575], [0.4, 0.595], [-0.06, 0.6]], 0.75, jok, { tumpul: 0.022 }); for (const x of [-0.25, 0, 0.25]) r.papan([[-0.1, 0.6], [0.0, 0.6], [-0.03, 0.94], [-0.07, 0.98], [-0.11, 0.96]], 0.245, jok, { x, tumpul: 0.022 });
  r.kotak(0.74, 0.16, 0.04, 0, 0.36, 0.42, k);
  // tudung: melengkung ke bawah di depan dan belakang, berjurai di tepinya
  const profil = (t: number): [number, number] => [campur(-0.2, 0.86, t), 1.5 - 0.42 * Math.abs(t - 0.46) ** 2.4 + 0.02 * Math.sin(t * PI * 4)], luar: [number, number][] = [], dalam: [number, number][] = [];
  for (let i = 0; i <= 14; i++) { const [z, y] = profil(i / 14); luar.push([z, y]); dalam.unshift([z, y - 0.022]); }
  const belang: Cat = (_x, y, z, w) => w.set(Math.floor((z + 2.02) * 7.2) % 2 ? aksen : utama).multiplyScalar(y > 1.3 ? 1 : 0.92);
  r.papan([...luar, ...dalam], 0.94, belang, { tumpul: 0.004, ubah: (v) => { v.y -= 0.32 * (v.x / 0.47) ** 4 * 0.3; } });
  for (const [z, y] of [profil(0), profil(1)]) for (let i = 0; i < 9; i++) r.tambah(new THREE.ConeGeometry(0.052, 0.075, 3), i % 2 ? utama : aksen, [-0.416 + i * 0.104, y - 0.045 - 0.096 * ((-0.416 + i * 0.104) / 0.47) ** 4, z], [PI, 0, 0], [1, 1, 0.3]);
  // garpu dan poros roda depan
  r.tambah(new THREE.CylinderGeometry(0.018, 0.018, 1.06, 8), BESI, [0, RODA, DEPAN.z], [0, 0, PI / 2]); for (const s of [1, -1]) r.ruas([s * 0.2, RODA, DEPAN.z], [s * 0.05, 0.4, 0.02], 0.02, BESI, 7);
  return r.jadi();
}
const engkolBecak = () => { const r = new Rakit(); r.tambah(new THREE.TorusGeometry(0.074, 0.007, 5, 22), KROM, [-0.062, 0, 0], [0, PI / 2, 0]); for (let i = 0; i < 5; i++) r.kotak(0.006, 0.07, 0.014, -0.062, Math.cos(i * 1.257) * 0.038, Math.sin(i * 1.257) * 0.038, KROM, [i * 1.257, 0, 0]); for (const s of [1, -1]) r.ruas([s * 0.078, 0, 0], [s * 0.078, s * LENGAN, 0], 0.011, KROM, 7); return r.jadi(); };
const pedalBecak = () => { const r = new Rakit(); r.kotak(0.085, 0.018, 0.075, 0, 0, 0, KARET); r.kotak(0.07, 0.022, 0.012, 0, 0, 0.03, 0xe08a2e); return r.jadi(); };

let alat: { mat: THREE.Material; roda: THREE.BufferGeometry; engkol: THREE.BufferGeometry; pedal: THREE.BufferGeometry } | null = null;
const rakitan = new Map<number, { rangka: THREE.BufferGeometry; kabin: THREE.BufferGeometry; diam?: THREE.BufferGeometry }>();
/** Becak yang dikayuh dari sadel belakang. Kursi penumpangnya ikut berbelok, dan rodanya tiga, jadi tidak bisa miring. */
export class Becak extends Berat implements Tunggangan {
  readonly jenis = 'becak'; readonly gaya = { nama: 'becak' }; readonly acuan = this.root;
  readonly fisik: Fisik = { depan: DEPAN.z, belakang: BELAKANG, sela: DEPAN.x, laju: [3.4, 5], gas: [0.75, 2.4, 0.9], setir: 0.44, genggam: 4.5, geser: 0.3, miring: 0, badan: [[0.42, 0.6], [-0.4, 0.4], [-1.1, 0.32]], kotak: [[0.56, -0.12, 0.96], [0.17, -1.46, -0.1]], berat: true, berdiri: 0.4, zNaik: -0.7, turunSeketika: 0.95 };
  private isi = new THREE.Group(); private diam: THREE.Mesh; private kabin = new THREE.Group(); private roda: THREE.Mesh[]; private engkol: THREE.Mesh; private pedal: THREE.Mesh[]; private putar = -1.35; private laju = 0; private tenaga = 0;
  constructor(ragam = 0) {
    super(); const u = (alat ??= { mat: soft({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), roda: rodaBecak(), engkol: engkolBecak(), pedal: pedalBecak() }), [a, b] = CAT_BECAK[ragam % CAT_BECAK.length];
    if (!rakitan.has(ragam)) rakitan.set(ragam, { rangka: rangkaBecak(a, b), kabin: kabinBecak(a, b) }); const q = rakitan.get(ragam)!;
    const buat = (g: THREE.BufferGeometry, induk: THREE.Object3D, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, u.mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); induk.add(m); return m; };
    this.root.add(this.isi); this.isi.add(this.kabin); buat(q.rangka, this.isi); buat(q.kabin, this.kabin);
    this.roda = [buat(u.roda, this.kabin, DEPAN.x, RODA, DEPAN.z), buat(u.roda, this.kabin, -DEPAN.x, RODA, DEPAN.z), buat(u.roda, this.isi, 0, RODA, BELAKANG)]; this.engkol = buat(u.engkol, this.isi, 0, ENGKOL.y, ENGKOL.z); this.pedal = [buat(u.pedal, this.isi), buat(u.pedal, this.isi)];
    this.kabin.rotation.y = 0.16; this.gambar(); this.root.updateMatrixWorld(true);
    if (!q.diam) { const semua: THREE.BufferGeometry[] = []; this.isi.traverse((o) => { if ((o as THREE.Mesh).isMesh) semua.push((o as THREE.Mesh).geometry.clone().applyMatrix4(o.matrixWorld)); }); q.diam = mergeGeometries(semua); }
    this.diam = buat(q.diam, this.root); this.isi.visible = false; if (q.diam!.index) pasangVersi(this.diam, buatVersi(q.diam!, [[8, 0.004], [18, 0.012], [45, 0.03]], 0.012));
  }
  parkir() { this.isi.visible = false; this.diam.visible = true; this.root.rotation.z = 0; this.laju = this.tenaga = 0; }
  naik() { this.isi.visible = true; this.diam.visible = false; }
  protected siap(u: number, setir: number) { this.naik(); this.laju = 0; this.kabin.rotation.y = campur(0.16, setir * 0.8, lembut(u, 0, 0.6)); this.gambar(); this.duduk(0, setir); }
  update(dt: number, k: Gowes) {
    const d = (k.laju * dt) / RODA, ikut = k.kayuh || k.laju < -0.05; for (const r of this.roda) r.rotation.x += d;
    // gir besar dan berat: engkolnya pelan, dan badannya menekan lebih kuat saat mulai jalan
    this.laju = dekati(this.laju, ikut ? (k.laju / RODA) * 0.5 : 0, ikut ? 12 : 7, dt); this.putar += this.laju * dt; this.tenaga = dekati(this.tenaga, k.kayuh ? 1 - 0.6 * Math.min(1, Math.max(0, k.laju) / 3.4) : 0, 5, dt);
    this.kabin.rotation.y = k.setir * 0.8; this.gambar(); this.duduk(k.guncang ?? 0, k.setir);
  }
  private gambar() { this.engkol.rotation.x = this.putar; this.pedal.forEach((p, i) => { const s = i ? -1 : 1; p.position.set(s * 0.125, ENGKOL.y + s * LENGAN * Math.cos(this.putar), ENGKOL.z + s * LENGAN * Math.sin(this.putar)); }); }
  private duduk(guncang: number, setir: number) {
    const d = this.dudukan, s = Math.sin(this.putar); d.gagang ??= v3(-1, 0, 0); const kuat = 0.4 + this.tenaga; d.pinggul.set(s * 0.016 * kuat, SADEL.y + 0.068 + guncang, SADEL.z); d.condong = 0.2 + 0.2 * this.tenaga - guncang * 2; d.goyang = Math.cos(this.putar) * 0.06 * kuat; d.tegak = 0; d.tengok = setir * 0.5;
    SISI.forEach((n, i) => { const q = i ? -1 : 1; d.telapak[n].copy(this.pedal[i].position); d.telapak[n].y += 0.011; d.datar[n] = 0; d.jinjit[n] = 0.14 - 0.22 * q * s; this.pedal[i].rotation.x = d.jinjit[n] * 0.8; d.pegang[n].set(q * SETANG.x, SETANG.y, SETANG.z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.kabin.rotation.y); });
  }
}

// ---------- motor ----------
/** Letak pinggul Farel: di ujung depan jok saat jalan, dan turun ke sela kaki saat berhenti, karena kakinya belum sampai dari jok. */
const JALAN = { y: 0.852, z: -0.03 };
/** Motor bebek yang dikendarai Farel. Badannya memakai Kendaraan yang sama dengan motor di jalan. */
export class Motor extends Berat implements Tunggangan {
  readonly jenis = 'motor'; readonly gaya = { nama: 'motor bebek' };
  readonly fisik: Fisik = { depan: MOTOR.depan, belakang: MOTOR.belakang, sela: 0, laju: [10, 14.5], gas: [1.1, 3.4, 1], setir: 0.6, genggam: 9, geser: 1, miring: 1, badan: [[0.58, 0.28], [0, 0.36], [-0.6, 0.3]], kotak: [[0.3, -0.92, 0.9]], berat: true, berdiri: 0.42, zNaik: -0.06, turunSeketika: 0.8 };
  private k: Kendaraan | null = null; private diam: THREE.Mesh; private mesin = new Loop('motor'); private badan = new THREE.Group(); private y: number | null = null; private gas = 0; private setir = 0;
  constructor(private warna: number) { super(); this.diam = kendaraanParkir('motor', warna); this.root.add(this.diam); }
  get acuan() { return this.k?.badan ?? this.badan; }
  /** Setelah ditabrak motornya tergeletak: 0 = berdiri, 1 = rebah di sisi `rebahKe`. */
  private rebah = 0; private rebahV = 0; private rebahKe: 1 | -1 | 0 = 0; private sisiRebah: 1 | -1 = 1;
  jatuhkan(s: 1 | -1) { this.rebahKe = this.sisiRebah = s; this.rebahV = 1.2; }
  tegakkan() { this.rebahKe = 0; }
  diamkan(dt: number) {
    if (!this.rebahKe && this.rebah <= 0) return 0; let bentur = 0;
    if (this.rebahKe) { if (this.rebah < 1) { this.rebahV += 7 * dt; this.rebah += this.rebahV * dt; if (this.rebah >= 1) { this.rebah = 1; bentur = 1; } } } else this.rebah = Math.max(0, this.rebah - dt / 0.7);
    const u = this.rebahKe ? this.rebah : lembut(this.rebah, 0, 1); this.root.rotation.z = -this.sisiRebah * 1.2 * u; this.diam.position.y = 0.06 * u; return bentur;
  }
  parkir() { this.rebah = this.rebahKe = 0; this.diam.position.y = 0; this.mesin.henti(); if (this.k) this.k.g.visible = false; this.diam.visible = true; this.root.rotation.z = 0; this.y = null; this.gas = 0; this.turun = 1; }
  naik() { if (!this.k) this.root.add((this.k = new Kendaraan('motor', this.warna, null)).g); this.k.g.visible = true; this.k.mulai(); this.diam.visible = false; this.turun = 1; this.y = null; }
  protected siap(u: number, setir: number, dt: number) { if (this.diam.visible) this.naik(); this.turun = 1; this.root.rotation.z = -campur(MOTOR.miring, 0.1, u); this.setir = campur(0.42, setir, lembut(u, 0, 0.6)); this.k!.maju(dt, 0, { setir: this.setir }); this.duduk(0, 0); this.mesin.atur(0.22 * lembut(u, 0.7, 1), 0.7); }
  update(dt: number, k: Gowes) {
    const y = this.root.position.y, naik = this.y === null ? 0 : THREE.MathUtils.clamp(y - this.y, -0.1, 0.1); this.y = y; this.turun = Math.abs(this.turun - +k.berhenti) < 0.002 ? +k.berhenti : dekati(this.turun, +k.berhenti, k.berhenti ? 8 : 6, dt);
    this.setir = k.setir; this.root.rotation.z = -0.1 * this.turun; this.k!.maju(dt, k.laju, { putar: k.belok ?? 0, naik, setir: k.setir }); this.gas = dekati(this.gas, k.kayuh ? 1 : 0, 6, dt); this.duduk(k.guncang ?? 0, k.belok ?? 0);
    const v = Math.min(1.2, Math.abs(k.laju) / 14); this.mesin.atur(0.3 + 0.35 * v + 0.15 * this.gas, 0.7 + 0.6 * v + 0.14 * this.gas);
  }
  private duduk(guncang: number, belok: number) {
    const d = this.dudukan, u = this.turun * this.turun * (3 - 2 * this.turun), z = this.root.rotation.z; d.gagang ??= v3(...MOTOR.arahGagang); const G = MOTOR.gagang, P = MOTOR.pijak.depan, L = MOTOR.leher;
    d.pinggul.set(0.085 * u, campur(JALAN.y + guncang, 0.475, u), campur(JALAN.z, 0.065, u)); d.condong = campur(0.16 + 0.1 * this.gas - guncang * 2, -0.06, u); d.goyang = 0; d.tegak = campur(-belok * 0.05, -z, u); d.tengok = this.setir * 0.6;
    SISI.forEach((n, i) => {
      const s = i ? -1 : 1; d.telapak[n].set(s * P[0], P[1] + 0.02, P[2] - 0.02); d.jinjit[n] = 0.5 * (1 - u); d.datar[n] = 0;
      if (!i) { const x = 0.3, y = -x * Math.sin(z); d.telapak.L.lerp(v3(x, y, 0.12), u); d.telapak.L.x += 0.05 * Math.sin(PI * u); d.datar.L = -z * u; }
      d.pegang[n].set(s * G[0], G[1], G[2]).sub(v3(...L)).applyQuaternion(this.k!.setang).add(v3(...L));
    });
  }
}
