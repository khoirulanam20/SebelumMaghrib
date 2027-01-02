import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rakit } from '../core/rakit';
import { soft } from '../core/materials';
import { buatVersi, pasangVersi } from '../render/versi';
import type { Dudukan } from './rig';
import type { Fisik, Tunggangan } from './tunggangan';
import { rasa, type Bentuk, type Spek, type UkuranRoda } from '../game/spekSepeda';

// Sepeda anak di gambar desain. Ukuran dalam meter, depan = +z, kiri = +x; rantai ada di sisi kanan.
const KROM = 0xc4cad0, KARET = 0x2b2b2e, BESI = 0x6b7076;
// Semua bentuk digambar dengan ukuran sedang di bawah ini, lalu direntangkan ke ukuran lain oleh `bentang`.
const RODA = 0.215, POROS_B = { y: RODA, z: -0.44 }, POROS_D = { y: RODA, z: 0.46 }, ENGKOL = { y: 0.235, z: -0.02 }, LENGAN = 0.07, GIR = 0.075, GIR_B = 0.022, XR = -0.052;
/** Miring ke kiri saat diparkir pada standar samping. */
const MIRING_PARKIR = 0.13;
const SETANG_Y = 0.46, SETANG_Z = 0.355, SUDUT = -0.331;
type YZ = [y: number, z: number];
/** Yang diukur dari tiap ukuran: jari-jari roda, letak poros dan engkol, naiknya sadel dan setang, miring saat berhenti bertumpu satu kaki, dan tumit yang terangkat supaya kakinya sampai (m). */
const UKURAN: Record<UkuranRoda, { roda: number; belakang: number; depan: number; engkol: number; sadel: number; setang: number; miring: number; jinjit: number }> = {
  kecil: { roda: 0.175, belakang: -0.385, depan: 0.385, engkol: 0.2, sadel: -0.06, setang: -0.045, miring: 0.13, jinjit: 0 },
  sedang: { roda: RODA, belakang: POROS_B.z, depan: POROS_D.z, engkol: ENGKOL.y, sadel: 0, setang: 0, miring: 0.15, jinjit: 0 },
  besar: { roda: 0.245, belakang: -0.475, depan: 0.505, engkol: 0.25, sadel: 0.034, setang: 0.036, miring: 0.18, jinjit: 0.012 },
  dewasa: { roda: 0.262, belakang: -0.49, depan: 0.525, engkol: 0.262, sadel: 0.056, setang: 0.056, miring: 0.22, jinjit: 0.024 },
};
/** Hitungan satu ukuran, dengan tinggi sadel dan setangnya sendiri. */
export interface Bentang { roda: number; porosB: { y: number; z: number }; porosD: { y: number; z: number }; engkol: { y: number; z: number }; /** Naiknya sadel dan setang dari ukuran sedang. */ sadel: number; setang: number; miring: number; jinjit: number; /** Pindahkan titik ukuran sedang ke ukuran ini. */ titik(y: number, z: number): YZ; sumbu: YZ; balik: THREE.Matrix4; rantai: ReturnType<typeof buatRantai>; mata: number; rebah: number }
function buatBentang(n: UkuranRoda, naikSadel: number, naikSetang: number): Bentang {
  const u = UKURAN[n], k = u.roda / RODA, sadel = u.sadel + naikSadel, setang = u.setang + naikSetang, dz = u.depan - 0.102 * k - 0.358, dy = 0.45 * (k - 1), rak = 2 * (u.roda - RODA);
  // jangkar: titik di ukuran sedang, dan pergeserannya. Yang di antaranya ikut menurut dekatnya. Pipa kepala dan garpu menjauh dari roda, tetapi sumbunya tetap semiring semula
  const leher = (y: number, naik: number): [number, number, number, number] => { const z = 0.355 - (y - 0.46) * 0.3436; return [y, z, naik, dz + dy * 0.3436 - naik * 0.3436]; };
  const batang = leher(0.655, dy * 0.2 + setang * 0.8);
  const J: [y: number, z: number, naik: number, maju: number][] = [
    [RODA, POROS_B.z, u.roda - RODA, u.belakang - POROS_B.z], [RODA, POROS_D.z, u.roda - RODA, u.depan - POROS_D.z], [ENGKOL.y, ENGKOL.z, u.engkol - ENGKOL.y, 0], [0.462, -0.15, sadel, 0], [0.462, -0.27, sadel, 0], [0.41, -0.137, sadel * 0.85, 0],
    leher(0.45, dy), leher(0.6, (dy + setang) / 2), batang, [0.72, 0.29, batang[2], batang[3]], [0.765, 0.21, setang, batang[3] * 0.5], [0.765, 0.09, setang, 0],
    [0.482, -0.3, rak, 0], [0.482, -0.45, rak, u.belakang - POROS_B.z], [0.482, -0.6, rak, u.belakang - POROS_B.z], [0.485, 0.55, rak, dz], [0.64, 0.6, rak, dz], [0.6, 0.38, rak, dz],
  ];
  const diam = J.every((q) => Math.abs(q[2]) + Math.abs(q[3]) < 1e-9);
  const titik = (y: number, z: number): YZ => { if (diam) return [y, z]; let w = 0, a = 0, b = 0; for (const [jy, jz, naik, maju] of J) { const q = 1 / (((y - jy) ** 2 + (z - jz) ** 2) ** 2 + 1e-9); w += q; a += q * naik; b += q * maju; } return [y + a / w, z + b / w]; };
  const porosB = { y: u.roda, z: u.belakang }, porosD = { y: u.roda, z: u.depan }, engkol = { y: u.engkol, z: ENGKOL.z }, geser = dz + dy * 0.3436, sumbu: YZ = [SETANG_Y, SETANG_Z + geser], rantai = buatRantai(porosB, engkol);
  return { roda: u.roda, porosB, porosD, engkol, sadel, setang, miring: u.miring, jinjit: u.jinjit, titik, sumbu, balik: new THREE.Matrix4().makeRotationX(SUDUT).setPosition(0, ...sumbu).invert(), rantai, mata: 2 * Math.round(rantai.panjang / 0.042), rebah: 1.12 + Math.atan(u.engkol / 0.1475) - Math.atan(ENGKOL.y / 0.1475) };
}
/** Rentangkan geometri ukuran sedang. */
function rentang(g: THREE.BufferGeometry, u: Bentang) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [y, z] = u.titik(p.getY(i), p.getZ(i)); p.setY(i, y); p.setZ(i, z); } return g; }
/** Sudut engkol saat berhenti: pedal kanan di depan, siap dikayuh lagi. */
const ENGKOL_DIAM = -1.35;

/** Bentuk dan warna satu sepeda. Letak sadel, pedal, dan pegangan sama di semua bentuk; yang membedakannya hanya ukuran. */
export interface Gaya { nama: string; bentuk: Bentuk; cat: number; aksen: number; jok: number; pegangan: number; velg?: number; ban?: number; keranjang?: number }
export const GAYA = {
  farel: { nama: 'sepedamu', bentuk: 'mini', cat: 0xdb7a34, aksen: 0xdb7a34, jok: 0x8c4c2b, pegangan: 0xb5562f, keranjang: KROM },
  miniPink: { nama: 'sepeda mini pink', bentuk: 'mini', cat: 0xe98aa8, aksen: 0xf6efe4, jok: 0xf6efe4, pegangan: 0xf6efe4, ban: 0x4a4348, keranjang: 0xf6efe4 },
  miniTosca: { nama: 'sepeda mini tosca', bentuk: 'mini', cat: 0x3fa79c, aksen: 0xf2d9a0, jok: 0x6b4a34, pegangan: 0x6b4a34, keranjang: 0xb98a4e },
  jengki: { nama: 'sepeda jengki', bentuk: 'jengki', cat: 0x2c3138, aksen: 0xcaa24a, jok: 0x6e3f26, pegangan: 0x2b2b2e },
  jengkiHijau: { nama: 'sepeda jengki hijau', bentuk: 'jengki', cat: 0x2f5d44, aksen: 0xe8dcc0, jok: 0x3a2a22, pegangan: 0x3a2a22 },
  bmxBiru: { nama: 'BMX biru', bentuk: 'bmx', cat: 0x2c6fc4, aksen: 0xf4c63c, jok: 0x2b2b2e, pegangan: 0xf4c63c, velg: 0xf4c63c },
  bmxMerah: { nama: 'BMX merah', bentuk: 'bmx', cat: 0xcf3a32, aksen: 0xf3f1ea, jok: 0x2b2b2e, pegangan: 0x2b2b2e, velg: 0xf3f1ea },
  gunungUngu: { nama: 'sepeda gunung ungu', bentuk: 'gunung', cat: 0x6f4bb0, aksen: 0x9fd84a, jok: 0x2b2b2e, pegangan: 0x2b2b2e },
  gunungKuning: { nama: 'sepeda gunung kuning', bentuk: 'gunung', cat: 0xe6b32e, aksen: 0x2c3138, jok: 0x2b2b2e, pegangan: 0x2b2b2e },
} satisfies Record<string, Gaya>;
export type NamaGaya = keyof typeof GAYA;

type P3 = [number, number, number];
/** Batang sepeda banyak yang kecil, jadi bulatan ujungnya cukup satu atau dua ruas. */
class Besi extends Rakit {
  override ruas(a: P3, c: P3, r: number, cat: number, seg = 7) { const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); this.tambah(new THREE.CapsuleGeometry(r, L, r > 0.012 ? 2 : 1, seg), cat, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], [e.x, e.y, e.z]); }
}
/** Per jok: lilitan tegak. */
class Pegas extends THREE.Curve<THREE.Vector3> { constructor(private x: number, private y: number, private z: number, private r: number, private h: number, private n: number) { super(); } getPoint(t: number, v = new THREE.Vector3()) { const a = t * this.n * Math.PI * 2; return v.set(this.x + Math.cos(a) * this.r, this.y - this.h / 2 + t * this.h, this.z + Math.sin(a) * this.r); } }
const pipa = (r: Rakit, titik: P3[], tebal: number, warna: number, n = 18) => r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p))), n, tebal, tebal > 0.011 ? 12 : 8), warna);
/** Permukaan mulus dari irisan-irisan melingkar. Irisan pertama dan terakhir menguncup sendiri. */
function selubung(iris: P3[][]) {
  const n = iris[0].length, g = new THREE.BufferGeometry(), idx: number[] = []; g.setAttribute('position', new THREE.Float32BufferAttribute(iris.flat(2), 3));
  for (let i = 0; i + 1 < iris.length; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Nilai di antara titik-titik [s, nilai], dihaluskan. */
const antar = (t: [number, number][], s: number) => { let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i++; const k = Math.max(0, Math.min(1, (s - t[i][0]) / (t[i + 1][0] - t[i][0]))); return t[i][1] + (t[i + 1][1] - t[i][1]) * k; };
/** Pita melengkung di sekitar poros, untuk spakbor: punggungnya cembung dan tepinya tertekuk. Sudut dari +z ke atas, dalam derajat. */
function pita(r: Rakit, z: number, y: number, jari: number, dari: number, ke: number, w: number, warna: number) {
  const N = Math.max(8, Math.round(Math.abs(ke - dari) / 7)), iris: P3[][] = [], lintang = [-1, -0.86, -0.45, 0, 0.45, 0.86, 1];
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = ((dari + (ke - dari) * s) * Math.PI) / 180, tepi = Math.min(s, 1 - s) * N, l = (w / 2) * (tepi < 0.5 ? 0.9 : 1), t = tepi < 0.5 ? 0.0002 : 0.0026, di = (u: number, turun: number): P3 => { const q = jari - 0.0085 * u * u - turun; return [u * l, y + Math.sin(a) * q, z + Math.cos(a) * q]; };
    iris.push([...lintang.map((u) => di(u, 0)), ...[...lintang].reverse().map((u) => di(u * 0.95, t))]);
  }
  r.tambah(selubung(iris), warna);
}
/** Jok kulit: pantatnya lebar, pinggangnya ramping, hidungnya membulat. `l` = pengali lebarnya. */
function bentukJok(l: number) {
  const iris: P3[][] = []; for (let i = 0; i <= 18; i++) {
    const s = (1 - Math.cos((i / 18) * Math.PI)) / 2, tutup = Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, s))))) , ujung = Math.min(1, tutup * 1.9), x = antar([[0, 0.058], [0.14, 0.072], [0.3, 0.071], [0.5, 0.047], [0.7, 0.031], [0.88, 0.0255], [1, 0.023]], s) * l * ujung, atas = antar([[0, 0.482], [0.15, 0.492], [0.35, 0.49], [0.6, 0.4855], [0.85, 0.486], [1, 0.477]], s), bawah = antar([[0, 0.452], [0.3, 0.442], [0.7, 0.446], [1, 0.458]], s), c = (atas + bawah) / 2, h = ((atas - bawah) / 2) * ujung;
    iris.push(Array.from({ length: 18 }, (_, k): P3 => { const a = (k / 18) * Math.PI * 2, e = Math.sin(a), cs = Math.cos(a); return [Math.sign(cs) * Math.abs(cs) ** 0.8 * x, c + (e > 0 ? e ** 0.85 * h : e * h), -0.288 + s * 0.216]; }));
  }
  return selubung(iris);
}
function roda({ bentuk, aksen, velg = KROM, ban = KARET }: Gaya, R: number) {
  const r = new Besi(), gemuk = bentuk === 'gunung';
  r.tambah(new THREE.TorusGeometry(R - 0.027, 0.027, 10, 38), ban, [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, gemuk ? 1.25 : bentuk === 'jengki' ? 0.8 : 1]);
  if (gemuk) for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; r.kotak(0.02, 0.012, 0.016, i % 2 ? 0.014 : -0.014, Math.cos(a) * (R - 0.003), Math.sin(a) * (R - 0.003), ban, [a, 0, 0]); } // kembangan ban
  if (bentuk === 'jengki') r.tambah(new THREE.TorusGeometry(R - 0.04, 0.012, 5, 44), 0xe9e2d2, [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, 1.5]); // garis putih di sisi ban
  r.tambah(new THREE.TorusGeometry(R - 0.058, 0.008, 5, 38), velg, [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, 1.6]);
  r.tambah(new THREE.LatheGeometry([[0, -0.036], [0.011, -0.036], [0.012, -0.027], [0.021, -0.026], [0.021, -0.021], [0.013, -0.018], [0.012, 0], [0.013, 0.018], [0.021, 0.021], [0.021, 0.026], [0.012, 0.027], [0.011, 0.036], [0, 0.036]].map(([x, y]) => new THREE.Vector2(x, y)), 14), KROM, [0, 0, 0], [0, 0, Math.PI / 2]); const jeruji = new THREE.Vector3(), tegak = new THREE.Vector3(0, 1, 0), putar = new THREE.Quaternion(), arah = new THREE.Euler();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, b = a + (i % 4 < 2 ? 0.42 : -0.42), x = i % 2 ? 0.0235 : -0.0235, y0 = Math.cos(a) * 0.018, z0 = Math.sin(a) * 0.018, y1 = Math.cos(b) * (R - 0.06), z1 = Math.sin(b) * (R - 0.06); jeruji.set(-x, y1 - y0, z1 - z0); const L = jeruji.length(); arah.setFromQuaternion(putar.setFromUnitVectors(tegak, jeruji.normalize())); r.tambah(new THREE.CylinderGeometry(0.0016, 0.0016, L, 4, 1, true), KROM, [x / 2, (y0 + y1) / 2, (z0 + z1) / 2], [arah.x, arah.y, arah.z]); } // jari-jari menyilang
  r.tambah(new THREE.CapsuleGeometry(0.011, 0.026, 3, 10), bentuk === 'gunung' ? aksen : 0xf2a63a, [0, R - 0.115, 0], [0, 0, 0], [0.5, 1, 1]); // mata kucing di jari-jari
  return r.jadi();
}
/** Spakbor dan lampunya (`asli`) langsung digambar dengan ukuran rodanya, supaya tetap bulat; sisanya direntangkan. */
function rangka({ bentuk, cat, aksen, jok }: Gaya, ukur: Bentang) {
  const r = new Besi(), asli = new Besi(), B = ukur.porosB, santai = bentuk === 'mini' || bentuk === 'jengki';
  r.ruas([0, 0.465, 0.353], [0, 0.6, 0.307], 0.024, cat, 16); // pipa kepala
  if (bentuk === 'mini') { pipa(r, [[0, 0.56, 0.32], [0, 0.41, 0.2], [0, 0.345, 0.06], [0, 0.345, -0.105]], 0.016, cat); pipa(r, [[0, 0.485, 0.345], [0, 0.35, 0.2], [0, 0.265, 0.09], [0, ENGKOL.y, ENGKOL.z]], 0.019, cat); }
  else if (bentuk === 'jengki') { r.ruas([0, 0.56, 0.32], [0, 0.35, -0.107], 0.013, cat, 8); r.ruas([0, 0.5, 0.341], [0, 0.29, -0.063], 0.013, cat, 8); r.tambah(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 12), aksen, [0, 0.53, 0.331], [-0.33, 0, 0]); }
  else if (bentuk === 'bmx') { r.ruas([0, 0.56, 0.32], [0, 0.372, -0.122], 0.017, cat, 8); r.ruas([0, 0.49, 0.345], [0, ENGKOL.y, ENGKOL.z], 0.02, cat, 8); r.ruas([0, 0.525, 0.24], [0, 0.45, 0.062], 0.03, aksen, 8); r.kotak(0.012, 0.09, 0.07, 0, 0.482, 0.305, cat, [0.4, 0, 0]); } // busa pelindung dan pelat penguat
  else { r.ruas([0, 0.55, 0.324], [0, 0.362, -0.112], 0.021, cat, 9); r.ruas([0, 0.49, 0.345], [0, ENGKOL.y, ENGKOL.z], 0.028, cat, 9); r.ruas([0, 0.41, 0.195], [0, 0.33, 0.093], 0.0295, aksen, 9); r.ruas([0, 0.33, -0.12], [0, 0.29, -0.2], 0.012, KROM, 8); for (let i = 0; i < 6; i++) r.tambah(new THREE.TorusGeometry(0.02, 0.005, 5, 12), aksen, [0, 0.332 - i * 0.008, -0.12 - i * 0.016], [0.46, 0, 0]); r.tambah(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 10), 0x5bb4d8, [0, 0.36, 0.105], [0.86, 0, 0]); } // per belakang dan botol minum
  r.ruas([0, ENGKOL.y, ENGKOL.z], [0, 0.41, -0.137], 0.018, cat, 10); r.ruas([0, 0.41, -0.137], [0, 0.455, -0.168], 0.012, KROM, 8);
  r.tambah(new THREE.CylinderGeometry(0.027, 0.027, 0.075, 12), cat, [0, ENGKOL.y, ENGKOL.z], [0, 0, Math.PI / 2]);
  const tebal = bentuk === 'gunung' ? 0.012 : 0.009;
  for (const s of [1, -1]) {
    pipa(r, [[s * 0.02, ENGKOL.y, -0.05], [s * 0.037, 0.225, -0.16], [s * 0.04, POROS_B.y, POROS_B.z]], tebal, cat, 8); pipa(r, [[s * 0.014, santai ? 0.4 : 0.375, -0.14], [s * 0.037, santai ? 0.36 : 0.335, -0.24], [s * 0.04, POROS_B.y, POROS_B.z]], tebal, cat, 8);
    r.tambah(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 8), KROM, [s * 0.052, POROS_B.y, POROS_B.z], [0, 0, Math.PI / 2]);
    if (bentuk === 'bmx') r.ruas([s * 0.06, POROS_B.y, POROS_B.z], [s * 0.12, POROS_B.y, POROS_B.z], 0.014, KROM, 8); // jalu untuk yang dibonceng berdiri
    if (!santai) continue;
    // boncengan
    pipa(r, [[s * 0.02, 0.468, -0.235], [s * 0.05, 0.482, -0.3], [s * 0.055, 0.482, -0.52], [s * 0.03, 0.482, -0.6], [0, 0.482, -0.608]], 0.0065, KROM); r.ruas([s * 0.055, 0.482, -0.5], [s * 0.05, POROS_B.y, POROS_B.z], 0.005, KROM);
  }
  if (santai) {
    for (const z of [-0.33, -0.4, -0.47, -0.54]) r.ruas([-0.054, 0.482, z], [0.054, 0.482, z], 0.005, KROM, 6);
    pita(asli, B.z, B.y, ukur.roda + 0.029, 8, 200, 0.062, cat); asli.bola(0.02, 0, B.y + 0.085, B.z - ukur.roda - 0.023, 0xc8322a, [1.1, 1, 0.5]);
    if (bentuk === 'jengki') { pita(asli, B.z, B.y, ukur.roda + 0.0315, 160, 199, 0.05, 0xf3efe4); r.kotak(0.1, 0.035, 0.2, 0, 0.503, -0.44, jok); } // ujung spakbor putih, dan bantalan boncengan
  } else if (bentuk === 'gunung') r.papan([[-0.2, 0.43], [-0.42, 0.485], [-0.62, 0.5], [-0.62, 0.49], [-0.42, 0.472], [-0.2, 0.415]], 0.055, KARET, { tumpul: 0.003 });
  // jok: lebar di belakang, hidungnya ramping
  r.tambah(bentukJok(santai ? 1.05 : 0.82), jok); if (santai) for (const s of [1, -1]) r.tambah(new THREE.TubeGeometry(new Pegas(s * 0.036, 0.424, -0.252, 0.0105, 0.03, 3), 24, 0.0024, 3), KROM); if (santai) for (const s of [1, -1]) r.ruas([s * 0.045, 0.408, -0.252], [0, 0.418, -0.152], 0.0045, KROM, 5); // dudukan pernya for (const s of [1, -1]) r.ruas([s * 0.03, 0.436, -0.22], [0, 0.44, -0.15], 0.006, KROM, 6);
  // tutup rantai ramping di atas rantai, supaya rantainya tetap kelihatan
  const mulus = (t: [number, number][], n: number) => new THREE.SplineCurve(t.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((v): [number, number] => [v.x, v.y]);
  if (santai) r.papan([...mulus([[-0.4, 0.246], [-0.2, 0.288], [-0.03, 0.332], [0.03, 0.327], [0.075, 0.292], [0.088, 0.25]], 22), ...mulus([[0.078, 0.25], [0.064, 0.286], [0.026, 0.316], [-0.03, 0.32], [-0.2, 0.272], [-0.4, 0.237]], 22)], 0.034, bentuk === 'mini' && aksen !== cat ? aksen : cat, { tumpul: 0.004, x: XR });
  const g = rentang(r.jadi(), ukur); return santai ? mergeGeometries([g, asli.jadi()]) : g;
}
/** Garpu, roda depan, setang, dan keranjang ditulis di koordinat sepeda, lalu dipindahkan ke sumbu setang. */
function setang({ bentuk, cat, aksen, pegangan, keranjang }: Gaya, ukur: Bentang) {
  const r = new Besi(), asli = new Besi(), D = ukur.porosD, santai = bentuk === 'mini' || bentuk === 'jengki', besi = bentuk === 'gunung' ? KARET : KROM;
  r.ruas([0, 0.605, 0.305], [0, 0.655, 0.288], 0.014, KROM, 8); r.tambah(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 12), cat, [0, 0.452, 0.358], [-0.33, 0, 0]);
  for (const s of [1, -1]) {
    pipa(r, [[0, 0.45, 0.358], [s * 0.04, 0.435, 0.366], [s * 0.044, 0.33, 0.408], [s * 0.044, POROS_D.y, POROS_D.z]], 0.012, bentuk === 'bmx' ? KROM : cat, 14); r.tambah(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 8), KROM, [s * 0.052, POROS_D.y, POROS_D.z], [0, 0, Math.PI / 2]);
    if (bentuk === 'gunung') r.ruas([s * 0.044, 0.4, 0.38], [s * 0.044, 0.3, 0.422], 0.021, KARET, 8); // karet suspensi
    if (santai) {
      r.ruas([s * 0.05, POROS_D.y, POROS_D.z], [s * 0.03, 0.155, 0.235], 0.0035, KROM, 5);
      pipa(r, [[0, 0.655, 0.288], [s * 0.05, 0.662, 0.286], [s * 0.105, 0.735, 0.262], [s * 0.16, 0.765, 0.21], [s * 0.1885, 0.765, 0.14], [s * 0.192, 0.765, 0.115]], 0.0095, KROM, 24);
      r.tambah(new THREE.LatheGeometry([[0, -0.052], [0.014, -0.051], [0.0195, -0.046], [0.0195, -0.04], [0.0158, -0.037], ...[0, 1, 2, 3, 4].flatMap((i) => [[0.0155, -0.03 + i * 0.015], [0.0175, -0.0235 + i * 0.015]]), [0.0155, 0.044], [0.0098, 0.047]].map(([x, y]) => new THREE.Vector2(x, y)), 12), pegangan, [s * 0.1938, 0.765, 0.1045], [Math.PI / 2, 0, -s * 0.114]); pipa(r, [[s * 0.172, 0.758, 0.19], [s * 0.2, 0.742, 0.17], [s * 0.216, 0.735, 0.09]], 0.0045, KROM, 8);
    } else {
      pipa(r, bentuk === 'bmx' ? [[0, 0.655, 0.288], [s * 0.035, 0.66, 0.285], [s * 0.085, 0.745, 0.2], [s * 0.13, 0.767, 0.135], [s * 0.235, 0.765, 0.085]] : [[0, 0.655, 0.288], [s * 0.04, 0.685, 0.255], [s * 0.1, 0.75, 0.165], [s * 0.15, 0.765, 0.125], [s * 0.235, 0.765, 0.09]], bentuk === 'bmx' ? 0.0105 : 0.012, besi, 24);
      r.ruas([s * 0.165, 0.766, 0.119], [s * 0.232, 0.765, 0.088], 0.0175, pegangan, 10); pipa(r, [[s * 0.145, 0.758, 0.145], [s * 0.185, 0.75, 0.155], [s * 0.235, 0.742, 0.135]], 0.0045, KROM, 8);
    }
  }
  if (santai) { r.bola(0.026, 0.135, 0.79, 0.235, KROM, [1, 0.75, 1]); r.bola(0.007, 0.135, 0.811, 0.235, BESI); pita(asli, D.z, D.y, ukur.roda + 0.029, 62, 205, 0.062, cat); } // bel dan spakbor
  if (bentuk === 'bmx') { r.ruas([-0.083, 0.74, 0.205], [0.083, 0.74, 0.205], 0.008, KROM, 7); r.ruas([-0.04, 0.74, 0.205], [0.04, 0.74, 0.205], 0.022, aksen, 9); r.kotak(0.15, 0.12, 0.012, 0, 0.69, 0.3, aksen, [-0.33, 0, 0]); r.kotak(0.022, 0.075, 0.006, 0.012, 0.69, 0.309, cat, [-0.33, 0, 0]); r.kotak(0.03, 0.02, 0.006, -0.004, 0.712, 0.302, cat, [-0.33, 0, 0.6]); } // pelat nomor balap: angka 1
  if (bentuk === 'jengki') { r.tambah(new THREE.CylinderGeometry(0.042, 0.022, 0.05, 14), KROM, [0, 0.6, 0.372], [Math.PI / 2, 0, 0]); r.tambah(new THREE.CylinderGeometry(0.037, 0.037, 0.006, 14), 0xfff0c0, [0, 0.6, 0.399], [Math.PI / 2, 0, 0]); r.ruas([0, 0.6, 0.31], [0, 0.6, 0.35], 0.008, KROM, 6); pita(asli, D.z, D.y, ukur.roda + 0.0315, 175, 204, 0.05, 0xf3efe4); } // lampu dan ujung spakbor putih
  if (keranjang !== undefined) {
    // keranjang kawat: lebih lebar di atas
    const sudut = (t: number): P3[] => { const w = 0.095 + 0.03 * t, y = 0.485 + 0.155 * t, a = 0.385 - 0.005 * t, b = 0.55 + 0.045 * t; return [[w, y, a], [w, y, b], [-w, y, b], [-w, y, a]]; }, antara = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const bawah = sudut(0), atas = sudut(1), kawat = (a: P3, b: P3, t = 0.0035) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); r.tambah(new THREE.CylinderGeometry(t, t, L, 5, 1, true), keranjang, antara(a, b, 0.5), [e.x, e.y, e.z]); };
    for (const t of [0, 0.34, 0.67, 1]) { const c = sudut(t); c.forEach((p, i) => (t === 1 ? r.ruas(p, c[(i + 1) % 4], 0.0075, keranjang, 6) : kawat(p, c[(i + 1) % 4], 0.004))); }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) kawat(antara(bawah[i], bawah[(i + 1) % 4], k / 5), antara(atas[i], atas[(i + 1) % 4], k / 5));
    for (let k = 1; k < 5; k++) { kawat(antara(bawah[0], bawah[3], k / 5), antara(bawah[1], bawah[2], k / 5)); kawat(antara(bawah[0], bawah[1], k / 5), antara(bawah[3], bawah[2], k / 5)); }
    for (const s of [1, -1]) r.ruas([s * 0.03, 0.6, 0.385], [s * 0.012, 0.6, 0.31], 0.006, KROM, 6);
  }
  const g = rentang(r.jadi(), ukur); return santai ? mergeGeometries([g, asli.jadi()]) : g;
}
function engkol() {
  const r = new Besi(), t = Math.PI / 2;
  r.tambah(new THREE.TorusGeometry(GIR - 0.008, 0.006, 6, 36), KROM, [XR, 0, 0], [0, t, 0]); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; r.kotak(0.005, 0.012, 0.007, XR, Math.cos(a) * (GIR - 0.002), Math.sin(a) * (GIR - 0.002), KROM, [a, 0, 0]); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; r.ruas([XR, 0, 0], [XR, Math.cos(a) * 0.066, Math.sin(a) * 0.066], 0.0055, KROM, 6); }
  r.tambah(new THREE.CylinderGeometry(0.016, 0.016, 0.155, 10), BESI, [0, 0, 0], [0, 0, t]);
  for (const s of [1, -1]) { r.ruas([s * 0.075, 0, 0], [s * 0.075, s * LENGAN, 0], 0.0095, KROM, 8); r.ruas([s * 0.075, s * LENGAN, 0], [s * 0.135, s * LENGAN, 0], 0.006, BESI, 6); }
  return r.jadi();
}
function pedal() { const r = new Besi(); r.papan([[-0.031, -0.006], [-0.028, -0.009], [0.028, -0.009], [0.031, -0.006], [0.031, 0.006], [0.028, 0.009], [-0.028, 0.009], [-0.031, 0.006]], 0.075, KARET, { tumpul: 0.003 }); for (const z of [1, -1]) r.kotak(0.045, 0.01, 0.004, 0, 0, z * 0.032, 0xf2a63a); return r.jadi(); }
function standar() { const r = new Besi(); r.ruas([0, 0, 0], [0.03, -0.205, 0], 0.0075, KROM, 7); r.bola(0.013, 0.032, -0.21, 0, KARET, [1.3, 0.6, 1.3]); return r.jadi(); }

/** Letak dan arah titik ke-`s` (m) di sepanjang rantai: sisi atas ke depan, turun di gir depan, sisi bawah ke belakang. */
function buatRantai(POROS_B: { y: number; z: number }, ENGKOL: { y: number; z: number }) {
  const d = Math.hypot(POROS_B.z - ENGKOL.z, POROS_B.y - ENGKOL.y), arah = Math.atan2(POROS_B.y - ENGKOL.y, POROS_B.z - ENGKOL.z), b = Math.acos((GIR - GIR_B) / d);
  const atas = arah > 0 ? arah - b : arah + 2 * Math.PI - b, bawah = atas + 2 * b, lurus = Math.sqrt(d * d - (GIR - GIR_B) ** 2), depan = 2 * Math.PI - 2 * b, belakang = 2 * b, panjang = 2 * lurus + depan * GIR + belakang * GIR_B;
  const di = (p: { y: number; z: number }, r: number, a: number) => [p.z + Math.cos(a) * r, p.y + Math.sin(a) * r];
  return { panjang, titik(s: number, o: { y: number; z: number; a: number }) {
    s = ((s % panjang) + panjang) % panjang; let z: number, y: number, a: number;
    const garis = (p: number[], q: number[], t: number) => { z = p[0] + (q[0] - p[0]) * t; y = p[1] + (q[1] - p[1]) * t; a = Math.atan2(q[1] - p[1], q[0] - p[0]); };
    if (s < lurus) garis(di(POROS_B, GIR_B, atas), di(ENGKOL, GIR, atas), s / lurus);
    else if ((s -= lurus) < depan * GIR) { const k = atas - s / GIR; [z, y] = di(ENGKOL, GIR, k); a = k - Math.PI / 2; }
    else if ((s -= depan * GIR) < lurus) garis(di(ENGKOL, GIR, bawah), di(POROS_B, GIR_B, bawah), s / lurus);
    else { const k = bawah - (s - lurus) / GIR_B; [z, y] = di(POROS_B, GIR_B, k); a = k - Math.PI / 2; }
    o.z = z!; o.y = y!; o.a = a!;
  } };
}
const m4 = new THREE.Matrix4(), o3 = { y: 0, z: 0, a: 0 };

/** Keadaan sepeda dari pemain: laju maju (m/detik), sudut setang (positif = kiri), dan miring badan sepeda (negatif = kiri). */
export interface Gowes { laju: number; kayuh: boolean; ngebut: boolean; setir: number; miring: number; berhenti: boolean; tanahKiri: number; /** Naik turun badan karena jalan tidak rata (m). */ guncang?: number; /** Laju belok (radian per detik, kiri positif). */ belok?: number }

/** Bagian yang sama dipakai bersama oleh semua sepeda dengan gaya dan ukuran yang sama. Yang belum pernah dinaiki hanya menyimpan `diam`; bagian lainnya dibuat lagi saat dinaiki. */
interface Bagian { rangka: THREE.BufferGeometry; setang: THREE.BufferGeometry; roda: THREE.BufferGeometry }
const bagian = new Map<string, { diam?: THREE.BufferGeometry; rinci?: Bagian }>(), bentang = new Map<string, Bentang>(), rantaiMata = new Map<UkuranRoda, THREE.BufferGeometry>(), HAMPA = new THREE.BufferGeometry();
/** Debu tanah di bagian bawah, ditulis ke warna titiknya: tidak menambah gambar. Atasnya tetap bersih, supaya warna sepedanya mudah dikenali. */
const TANAH = new THREE.Color(0xa58a66);
function berdebu(g: THREE.BufferGeometry, kadar: (x: number, y: number, z: number) => number) {
  const p = g.attributes.position, c = g.attributes.color, w = new THREE.Color(); for (let i = 0; i < p.count; i++) { const k = kadar(p.getX(i), p.getY(i), p.getZ(i)); if (k > 0) { w.fromBufferAttribute(c, i).lerp(TANAH, k); c.setXYZ(i, w.r, w.g, w.b); } } return g;
}
const rakit = (gaya: Gaya, u: Bentang): Bagian => ({ rangka: berdebu(rangka(gaya, u), (_x, y, z) => (0.46 + 0.1 * Math.sin(z * 17) * Math.sin(y * 23 + 1)) * (1 - THREE.MathUtils.smoothstep(y, 0.14, 0.42))), setang: setang(gaya, u).applyMatrix4(u.balik), roda: berdebu(roda(gaya, u.roda), (_x, y, z) => { const a = Math.atan2(y, z); return Math.hypot(y, z) > u.roda - 0.07 ? 0.3 + 0.1 * Math.sin(a * 5 + 1) * Math.sin(a * 2) : 0.14; }) });
let umum: { mat: THREE.Material; engkol: THREE.BufferGeometry; pedal: THREE.BufferGeometry; standar: THREE.BufferGeometry } | null = null;
function mata(u: Bentang, kasar = false) { const r = new Besi(); if (kasar) { r.kotak(0.014, 0.012, (u.rantai.panjang / u.mata) * 0.96, 0, 0, 0, 0xffffff); return r.jadi(); } for (const s of [1, -1]) r.kotak(0.003, 0.012, (u.rantai.panjang / u.mata) * 0.92, s * 0.0055, 0, 0, 0xffffff); r.kotak(0.009, 0.007, 0.007, 0, 0, 0, 0xb0b0b0); return r.jadi(); }

/** Versi ringannya: [jarak dari kamera, galat] dalam meter, dan galat bayangannya. */
const TAHAP: [number, number][] = [[7, 0.003], [16, 0.01], [40, 0.03]], BAYANG = 0.008;
/** Panjang satu dorongan kaki saat mundur (m), dan bagian putarannya yang menapak. */
const AYUN = 0.26, NAPAK = 0.6;

/** Yang membedakan satu sepeda dari yang lain selain gayanya. `sadel` dan `setang` = beda tingginya dari ukuran biasa (m). */
export interface Pilihan { ukuran?: UkuranRoda; sadel?: number; setang?: number; spek?: Spek }
const BIASA: Spek = { kecepatan: 3, tarikan: 3, kelincahan: 3, ketahanan: 3, rem: 3 };
function fisikDari(u: Bentang, spek: Spek): Fisik {
  const r = rasa(spek), depan = u.porosD.z, belakang = u.porosB.z;
  return { depan, belakang, sela: 0, laju: r.laju, gas: [r.gas, 3.2, 1.6], setir: r.setir, genggam: r.genggam, geser: 1.8, miring: 0.75, badan: [[depan - 0.04, 0.12], [0, 0.22], [belakang + 0.04, 0.12]], kotak: [], berat: false, berdiri: 0.24, zNaik: -0.02, turunSeketika: 0.7, jari: u.roda, rebah: u.rebah, tinggi: 0.765 + u.setang, rem: r.rem, sigap: r.sigap, tanjak: r.tanjak, goyah: r.goyah, hentak: r.hentak };
}

export class Sepeda implements Tunggangan {
  readonly jenis = 'sepeda'; readonly fisik: Fisik; readonly ukur: Bentang; private kunci: string;
  root = new THREE.Group(); readonly acuan = this.root;
  /** Bagian yang bergerak, hanya digambar saat dipakai. Saat diparkir semuanya diganti satu mesh, supaya banyak sepeda tetap ringan. */
  private isi = new THREE.Group(); private diam: THREE.Mesh;
  /** Tempat duduk, pedal, dan setang untuk badan pengendara, di koordinat sepeda. */
  readonly dudukan: Dudukan = { pinggul: new THREE.Vector3(), condong: 0, tegak: 0, goyang: 0, telapak: { L: new THREE.Vector3(), R: new THREE.Vector3() }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: new THREE.Vector3(), R: new THREE.Vector3() }, tengok: 0, kepal: 1 };
  /** 0 = kedua kaki di pedal, 1 = kaki kiri menapak di tanah. */
  turun = 1;
  /** Dorongan kaki kiri saat mundur: fase langkahnya dan seberapa kuat (0..1). */
  private dorong = 0; private kuat = 0;
  private putar = 0; private laju = 0; private jarak = 0; private ngebut = 0; private pakaiStandar = 1;
  private setang = new THREE.Group(); private belakang: THREE.Mesh; private depan: THREE.Mesh; private engkol: THREE.Mesh; private pedal: Record<'L' | 'R', THREE.Mesh>; private standar: THREE.Mesh; private rantai: THREE.InstancedMesh; private rangka: THREE.Mesh; private kemudi: THREE.Mesh;
  constructor(readonly gaya: Gaya = GAYA.farel, { ukuran = 'sedang', sadel = 0, setang = 0, spek = BIASA }: Pilihan = {}) {
    const ku = `${ukuran}/${sadel}/${setang}`; if (!bentang.has(ku)) bentang.set(ku, buatBentang(ukuran, sadel, setang)); const ukur = (this.ukur = bentang.get(ku)!); this.fisik = fisikDari(ukur, spek); this.kunci = `${gaya.nama}/${ku}`;
    if (!rantaiMata.has(ukuran)) rantaiMata.set(ukuran, mata(ukur));
    const u = (umum ??= { mat: soft({ vertexColors: true }), engkol: engkol(), pedal: pedal(), standar: standar() }), { mat } = u; if (!bagian.has(this.kunci)) bagian.set(this.kunci, {});
    const simpan = bagian.get(this.kunci)!, b = simpan.rinci ?? (simpan.diam ? null : rakit(gaya, ukur)), isi = this.isi, buat = (g: THREE.BufferGeometry, induk: THREE.Object3D, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); induk.add(m); return m; };
    this.root.rotation.order = 'YXZ'; this.root.add(isi); this.rangka = buat(b?.rangka ?? HAMPA, isi);
    const sumbu = new THREE.Group(); sumbu.position.set(0, ...ukur.sumbu); sumbu.rotation.x = SUDUT; sumbu.add(this.setang); isi.add(sumbu);
    this.kemudi = buat(b?.setang ?? HAMPA, this.setang);
    const garpu = (this.garpu = new THREE.Group()); garpu.applyMatrix4(ukur.balik); this.setang.add(garpu);
    this.belakang = buat(b?.roda ?? HAMPA, isi, 0, ukur.porosB.y, ukur.porosB.z); this.depan = buat(b?.roda ?? HAMPA, garpu, 0, ukur.porosD.y, ukur.porosD.z);
    this.engkol = buat(u.engkol, isi, 0, ukur.engkol.y, ukur.engkol.z); this.pedal = { L: buat(u.pedal, isi), R: buat(u.pedal, isi) };
    const kaki = ukur.titik(0.225, -0.19); this.standar = buat(u.standar, isi, 0.045, ...kaki); this.standar.scale.setScalar(kaki[0] / 0.225);
    this.rantai = new THREE.InstancedMesh(rantaiMata.get(ukuran)!, mat, ukur.mata); this.rantai.frustumCulled = false; for (let i = 0; i < ukur.mata; i++) this.rantai.setColorAt(i, new THREE.Color(i % 2 ? 0x4c5056 : 0xa3a9b0)); isi.add(this.rantai);
    this.putar = ENGKOL_DIAM; this.setang.rotation.y = 0.35; this.gambar(); this.diam = buat((simpan.diam ??= this.lebur()), this.root); pasangVersi(this.diam, buatVersi(this.diam.geometry, TAHAP, BAYANG)); isi.visible = false;
    this.pasang(simpan.rinci ?? null); // puluhan sepeda warga cukup menyimpan satu bentuk diam
  }
  /** Setangnya sejauh ini lebih ke depan daripada ukuran sedang: badannya ikut maju waktu berdiri di sampingnya. */
  private get jangkau() { return Math.max(0, this.ukur.sumbu[1] - SETANG_Z); }
  private pasang(b: Bagian | null) { this.rangka.geometry = b?.rangka ?? HAMPA; this.kemudi.geometry = b?.setang ?? HAMPA; this.belakang.geometry = this.depan.geometry = b?.roda ?? HAMPA; if (b) for (const m of [this.rangka, this.kemudi, this.belakang, this.depan]) pasangVersi(m, buatVersi(m.geometry, TAHAP, BAYANG)); }
  /** Semua bagian dalam keadaan parkir, dilebur menjadi satu geometri. */
  private mataDiam?: THREE.BufferGeometry;
  private lebur() {
    this.root.updateMatrixWorld(true); const semua: THREE.BufferGeometry[] = [], m = new THREE.Matrix4(), c = new THREE.Color();
    this.isi.traverse((o) => {
      const q = o as THREE.InstancedMesh; if (!q.isMesh) return;
      for (let i = 0; i < (q.isInstancedMesh ? q.count : 1); i++) {
        const g = q.isInstancedMesh ? (this.mataDiam ??= mata(this.ukur, true)).clone() : q.geometry.clone(); if (q.isInstancedMesh) { q.getMatrixAt(i, m); q.getColorAt(i, c); g.applyMatrix4(m); const w = g.attributes.color; for (let k = 0; k < w.count; k++) w.setXYZ(k, w.getX(k) * c.r, w.getY(k) * c.g, w.getZ(k) * c.b); }
        semua.push(g.applyMatrix4(q.matrixWorld));
      }
    });
    return mergeGeometries(semua);
  }
  private rinci(ya: boolean) { if (ya && this.rangka.geometry === HAMPA) this.pasang((bagian.get(this.kunci)!.rinci ??= rakit(this.gaya, this.ukur))); this.isi.visible = ya; this.diam.visible = !ya; if (this.belDiam) this.belDiam.visible = !ya; }
  private garpu!: THREE.Group; private belDiam: THREE.Object3D | null = null;
  /** Bel di setang, di samping pegangan kanan. Dipasang juga di bentuk diamnya. */
  pasangBel(bel: THREE.Object3D) {
    if (this.belDiam) return; bel.position.set(-0.115, 0.735, 0.262); this.garpu.add(bel); const lalu = this.setang.rotation.y; this.setang.rotation.y = 0.35; for (const o of [this.setang.parent!, this.setang, this.garpu, bel]) o.updateMatrix();
    const d = (this.belDiam = bel.clone()); d.matrixAutoUpdate = false; d.matrix.copy(this.setang.parent!.matrix).multiply(this.setang.matrix).multiply(this.garpu.matrix).multiply(bel.matrix); this.root.add(d); d.visible = !this.isi.visible; this.setang.rotation.y = lalu;
  }
  /** Diparkir miring ke kiri pada standar samping. */
  parkir() { this.pakaiStandar = 1; this.roboh = 0; this.rebah = -MIRING_PARKIR; this.putarJatuh = this.goyah = 0; this.cemplung = null; this.geser.set(0, 0, 0); this.root.rotation.x = 0; this.root.rotation.z = -MIRING_PARKIR; this.rinci(false); }
  /** Roboh ke kiri (1) atau ke kanan (-1); 0 = berdiri. `batas` = sudut sampai menyentuh tanah atau tembok. */
  roboh: -1 | 0 | 1 = 0; batas = 1.12; /** Lama didorong (detik) dan luncuran di tanah (m/detik). */ goyah = 0; geser = new THREE.Vector3();
  /** Terperosok ke selokan: letak dan arah akhirnya. */
  cemplung: { x: number; z: number; yaw: number } | null = null;
  private rebah = -MIRING_PARKIR; private putarJatuh = 0;
  get tidur() { return this.roboh ? Math.max(0, Math.min(1, (-this.rebah * this.roboh) / this.ukur.rebah)) : 0; }
  jatuhkan(s: 1 | -1, batas = this.ukur.rebah, dorong = 1.5, langsung = false) { this.roboh = s; this.batas = batas; this.goyah = 0; this.putarJatuh = dorong; if (langsung) { this.rebah = -s * batas; this.putarJatuh = 0; this.miringkan(); } }
  private miringkan(tambah = 0) { this.root.rotation.z = this.rebah + tambah; }
  /** Gerak sepeda yang sedang tidak dipakai. Mengembalikan kerasnya benturan ke tanah pada frame ini, atau 0. */
  diamkan(dt: number) {
    if (!this.roboh) { if (this.goyah > 0) { this.goyah = Math.max(0, this.goyah - dt * 0.6); this.miringkan(Math.sin(this.goyah * 45) * this.goyah * 0.12); } return 0; }
    let f = -this.rebah * this.roboh, bentur = 0; if (f >= this.batas && !this.putarJatuh) return 0;
    this.putarJatuh += 13 * Math.sin(Math.max(0.2, f)) * dt; f += this.putarJatuh * dt;
    if (f >= this.batas) { f = this.batas; if (this.putarJatuh > 0.9) { bentur = Math.min(1, this.putarJatuh / 4); this.putarJatuh *= -0.24; } else this.putarJatuh = 0; }
    this.rebah = -this.roboh * f; this.miringkan(); return bentur;
  }
  /** Diberdirikan dari sisi jatuhnya (u dari 0 ke 1). Hasil letak badannya di acuan yang tegak: hanya ikut letak dan arah sepeda, tidak ikut miringnya. `jauh` = jarak berdiri di awal. `tarik` = sejauh apa sepedanya sudah ditarik mendekat; kakinya lalu diam di tempat. */
  berdirikan(u: number, jauh: number, tanah: (x: number, z: number) => number, tarik?: number) {
    const h = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (u - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const s = this.roboh || 1, d = this.dudukan, luar = s > 0 ? 'L' : 'R', dalam = s > 0 ? 'R' : 'L', angkat = h(0.18, 0.9), bungkuk = 1 - h(0.2, 0.8);
    this.rebah = mix(-s * this.batas, -MIRING_PARKIR, angkat); this.miringkan(); this.setang.rotation.y = 0.35; this.setang.parent!.updateMatrix(); this.setang.updateMatrix();
    const z = this.rebah, m = new THREE.Matrix4().makeRotationZ(z).multiply(this.setang.parent!.matrix).multiply(this.setang.matrix).multiply(this.ukur.balik);
    // satu tangan di tengah setang, satu di pegangan yang dekat; kakinya melangkah masuk sambil sepedanya naik
    d.pegang[luar].set(s * 0.194, ...this.ukur.titik(0.768, 0.105)).applyMatrix4(m); d.pegang[dalam].set(s * 0.02, ...this.ukur.titik(0.68, 0.275)).applyMatrix4(m);
    const kaki = (n: 'L' | 'R', awal: number, akhir: number, a: number, b: number, zz: number) => { const p = tarik === undefined ? h(a, a + 0.2) : 0, q = tarik === undefined ? h(b, b + 0.2) : 0, x = tarik !== undefined ? awal - tarik : mix(awal, akhir, (p + q) / 2); d.telapak[n].set(s * x, tanah(s * x, zz) + 0.035 * (Math.sin(Math.PI * p) + Math.sin(Math.PI * q)), zz); d.jinjit[n] = 0.25 * (Math.sin(Math.PI * p) + Math.sin(Math.PI * q)); d.datar[n] = 0; return x; };
    const x = (kaki(dalam, jauh - 0.07, 0.17, 0.28, 0.6, -0.03) + kaki(luar, jauh + 0.07, 0.31, 0.42, 0.74, -0.01)) / 2;
    d.pinggul.set(s * x, tanah(s * x, -0.05) + 0.405 - 0.15 * bungkuk, -0.05 - 0.06 * bungkuk + this.jangkau * 0.9); d.condong = 0.1 + 0.75 * bungkuk + this.jangkau * 1.8 + (s < 0 ? 0.32 * h(0.5, 0.75) * (1 - h(0.88, 1) * 0.9) : 0); d.goyang = 0; d.tegak = s * 0.45 * bungkuk; d.tengok = -s * 0.35 * bungkuk;
    return x;
  }
  /** Dituntun sejauh `d` meter: rodanya berputar, standarnya terlipat, dan badannya hampir tegak. `standar` 1 = standarnya diturunkan lagi sebelum `parkir`. */
  dituntun(dt: number, d: number, standar = 0) {
    if (!this.isi.visible) { this.rinci(true); this.pakaiStandar = 1; this.setang.rotation.y = 0.35; } const e = 1 - Math.exp(-dt * 8);
    this.pakaiStandar += (standar - this.pakaiStandar) * e; this.setang.rotation.y += (0.35 * standar - this.setang.rotation.y) * e; this.roboh = 0; this.rebah = -MIRING_PARKIR * this.pakaiStandar; this.miringkan(); this.gulir(d); this.gambar();
  }
  naik() { this.rinci(true); this.turun = 1; this.laju = 0; }

  update(dt: number, k: Gowes) {
    const ease = (v: number, to: number, r: number) => v + (to - v) * (1 - Math.exp(-dt * r));
    this.pakaiStandar = ease(this.pakaiStandar, 0, 10); this.turun = Math.abs(this.turun - +k.berhenti) < 0.002 ? +k.berhenti : ease(this.turun, +k.berhenti, k.berhenti ? 9 : 11); this.ngebut = ease(this.ngebut, k.ngebut && k.kayuh ? 1 : 0, 4);
    // roda berputar sejauh jarak tempuh. Engkol hanya ikut saat dikayuh; selebihnya roda bebas
    const d = (k.laju * dt) / this.ukur.roda; this.belakang.rotation.x += d; this.depan.rotation.x += d / Math.max(0.6, Math.cos(k.setir));
    this.laju = ease(this.laju, k.kayuh ? (k.laju / this.ukur.roda) * (GIR_B / GIR) : 0, k.kayuh ? 14 : 9); let geser = this.laju * dt;
    if (k.berhenti) { const s = ENGKOL_DIAM - this.putar; geser += Math.atan2(Math.sin(s), Math.cos(s)) * (1 - Math.exp(-dt * 6)); }
    this.putar += geser; this.jarak += geser * GIR;
    this.kuat = ease(this.kuat, k.laju < -0.15 ? 1 : 0, 9); this.dorong = this.kuat < 0.02 ? 0.3 : (this.dorong + Math.max(0, (-k.laju * dt * NAPAK) / AYUN)) % 1;
    this.setang.rotation.y = k.setir; this.root.rotation.z = k.miring - this.turun * this.ukur.miring;
    this.gambar(); this.duduk(k);
  }
  /** Rantai yang lepas menggantung di luar gir: 1 = lepas, 0 = terpasang. */ private rantaiLepas = 0;
  /** Dibetulkan sambil berdiri di standarnya: engkol maju `d` radian, dan roda belakang ikut kalau rantainya terpasang. `roda` = putaran roda tambahan. */
  bengkel(d: number, lepas: number, roda = 0) { this.rinci(true); this.rantaiLepas = lepas; this.putar += d; this.jarak += d * GIR; this.belakang.rotation.x += roda + (lepas < 0.5 ? (d * GIR) / GIR_B : 0); this.gambar(); }
  /** Didorong atau dituntun sejauh `d` meter tanpa dikayuh: kedua rodanya berputar. */
  gulir(d: number) { this.depan.rotation.x += d / this.ukur.roda; this.belakang.rotation.x += d / this.ukur.roda; }
  /** Pedal kanan, letaknya di koordinat sepeda. */
  get pedalKanan() { return this.pedal.R; }
  /** Ban belakang penyok di bagian yang menapak: 0 = keras, 1 = kempis. Bentuknya dibuat sekali, lalu diubah di tempat. */
  kempiskan(k: number) {
    const m = this.belakang; this.rinci(true); if (k <= 0) { if (this.banAsli) { m.geometry.dispose(); m.geometry = this.banAsli; this.banAsli = null; } return; }
    if (!this.banAsli) { this.banAsli = m.geometry; m.geometry = m.geometry.clone(); } const a = this.banAsli.attributes.position, b = m.geometry.attributes.position, r = this.ukur.roda, s = Math.sin(m.rotation.x), c = Math.cos(m.rotation.x), lantai = -r + 0.026 * k;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y0 = a.getY(i), z0 = a.getZ(i), y = y0 * c - z0 * s, z = y0 * s + z0 * c, t = Math.max(0, lantai - y), yb = y + t, gembung = 1 + (Math.max(0, lantai + 0.03 - y) / 0.03) * 0.55 * k; b.setXYZ(i, x * gembung, yb * c + z * s, z * c - yb * s); }
    b.needsUpdate = true;
  }
  private banAsli: THREE.BufferGeometry | null = null;
  /** Naik (u dari 0 ke 1) atau turun (1 ke 0) dari sisi `s`: 1 = kiri, -1 = kanan. Kaki yang dekat sepeda diayun lewat belakang sadel. `tanah` = tinggi tanah di titik sekitar sepeda. */
  lompat(u: number, s: 1 | -1, setir: number, tanah: (x: number, z: number) => number) {
    const h = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (u - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const puncak = Math.sin(Math.PI * h(0.1, 0.9)), z = -mix(MIRING_PARKIR, this.ukur.miring, u) - s * 0.17 * puncak, d = this.dudukan; // sepedanya dimiringkan ke arah anaknya
    this.turun = 1; this.laju = this.kuat = 0; this.pakaiStandar = 1 - h(0.75, 1); this.root.rotation.z = z; this.setang.rotation.y = mix(0.35, setir, h(0, 0.6));
    this.gambar(); this.duduk({ laju: 0, kayuh: false, ngebut: false, setir, miring: 0, berhenti: true, tanahKiri: tanah(0.235, 0.05) });
    const bumi = (x: number, zz: number, naik = 0) => { const y = tanah(x, zz) + naik; return new THREE.Vector3(x * Math.cos(z) + y * Math.sin(z), y * Math.cos(z) - x * Math.sin(z), zz); };
    const luar = s > 0 ? 'L' : 'R', dalam = s > 0 ? 'R' : 'L', a = s > 0 ? h(0.12, 0.78) : h(0.1, 0.76), b = s > 0 ? h(0.74, 1) : h(0.5, 0.9), g = s > 0 ? h(0.3, 0.85) : h(0.28, 0.76), P = (x: number, y: number, zz: number) => new THREE.Vector3(x, ...this.ukur.titik(y, zz));
    d.telapak[dalam].copy(new THREE.CatmullRomCurve3([bumi(s * 0.17, -0.03), P(s * 0.2, 0.24, -0.24), P(s * 0.1, 0.5, -0.36), P(-s * 0.05, 0.53, -0.35), P(-s * 0.18, 0.38, -0.22), d.telapak[dalam].clone()]).getPoint(a));
    d.telapak[luar].lerpVectors(bumi(s > 0 ? 0.31 : -0.27, -0.01), d.telapak[luar].clone(), b); d.telapak[luar].y += 0.03 * Math.sin(Math.PI * b);
    d.jinjit[dalam] = d.jinjit[dalam] * a + 0.7 * Math.sin(Math.PI * a); d.jinjit[luar] = d.jinjit[luar] * b + 0.45 * puncak * (1 - b);
    d.datar[dalam] = mix(-z, d.datar[dalam], a); d.datar[luar] = mix(-z, d.datar[luar], b);
    d.pinggul.lerpVectors(bumi(s * 0.24, -0.05, 0.405), d.pinggul.clone(), g); d.pinggul.y += s > 0 ? 0.035 * puncak : 0.03 * puncak - 0.07 * Math.sin(Math.PI * h(0.4, 0.85)); // dari kanan badannya turun sedikit saat kedua kaki mengangkang
    d.pinggul.y += Math.max(0, this.ukur.sadel) * 0.8 * puncak; d.condong += 0.3 * puncak + (0.06 + this.jangkau * 2.6) * (1 - g); d.goyang = -s * 0.3 * puncak; d.tegak = -z;
    // tangan yang jauh memegang tengah setang dulu, baru pindah ke pegangannya
    const tengah = P(s * 0.02, 0.68, 0.275).applyMatrix4(this.ukur.balik).applyMatrix4(this.setang.matrix).applyMatrix4(this.setang.parent!.matrix); d.pegang[dalam].lerpVectors(tengah, d.pegang[dalam].clone(), h(0.35, 0.7));
  }
  private gambar() {
    const { engkol: E, rantai: R, mata: n, porosB: B } = this.ukur, L = this.rantaiLepas;
    this.engkol.rotation.x = this.putar; this.standar.rotation.set((1 - this.pakaiStandar) * 1.5, 0, this.pakaiStandar * 0.32);
    for (const s of [1, -1]) { const p = this.pedal[s > 0 ? 'L' : 'R']; p.position.set(s * 0.11, E.y + s * LENGAN * Math.cos(this.putar), E.z + s * LENGAN * Math.sin(this.putar)); }
    for (let i = 0; i < n; i++) { R.titik(this.jarak + (i / n) * R.panjang, o3); const t = L && Math.max(0, (o3.z - B.z) / (E.z + GIR - B.z)) * L; m4.makeRotationX(-o3.a).setPosition(XR - 0.014 * t, o3.y - 0.05 * t * t - 0.02 * Math.sin(Math.PI * Math.min(1, t)), o3.z - 0.03 * t * t); this.rantai.setMatrixAt(i, m4); }
    this.rantai.instanceMatrix.needsUpdate = true;
  }
  private duduk(k: Gowes) {
    const d = this.dudukan, u = this.turun * this.turun * (3 - 2 * this.turun), s = Math.sin(this.putar), z = this.root.rotation.z, pegangan = this.ukur.titik(0.768, 0.105);
    d.pinggul.set(s * 0.008 * (1 - u) + (0.012 + this.ukur.jinjit * 1.3) * u, (0.535 + this.ukur.sadel) * (1 - u) + (0.398 + 0.235 * Math.sin(this.ukur.miring) + this.ukur.jinjit) * u, -0.2 + 0.145 * u); d.condong = (0.2 + this.ngebut * 0.2 - (k.guncang ?? 0) * 2) * (1 - u) + 0.04 * u; d.pinggul.y += (k.guncang ?? 0) * (1 - u); d.goyang = Math.cos(this.putar) * 0.05 * (1 - u); d.condong += Math.max(0, Math.abs(k.setir) - 0.4) * (0.9 + 4 * Math.max(0, this.ukur.sadel)) * (1 - u); d.tegak = -z * (0.35 + 0.65 * u); d.tengok = k.setir * 0.6;
    for (const n of ['L', 'R'] as const) {
      const t = d.telapak[n], sisi = n === 'L' ? 1 : -1; t.copy(this.pedal[n].position); t.y += 0.009; d.datar[n] = 0;
      d.jinjit[n] = 0.12 - 0.2 * sisi * Math.sin(this.putar) * (1 - u); this.pedal[n].rotation.x = d.jinjit[n] * 0.8;
      if (n === 'L') { // kaki kiri pindah dari pedal ke tanah di samping sepeda
        const x = 0.235, y = k.tanahKiri * Math.cos(z) - x * Math.sin(z); t.x += (x - t.x) * u + 0.05 * Math.sin(Math.PI * u); t.y += (y - t.y) * u; t.z += (0.05 - t.z) * u; d.jinjit.L = d.jinjit.L * (1 - u) + this.ukur.jinjit * 14 * u; d.datar.L = -z * u;
        // mundur: telapak diam di tanah sementara sepedanya lewat, lalu diangkat dan ditapakkan lagi di belakang
        const f = this.dorong, g = f < NAPAK ? 0 : (f - NAPAK) / (1 - NAPAK), e = u * this.kuat, naik = Math.sin(Math.PI * g); t.z += e * AYUN * (f < NAPAK ? f / NAPAK - 0.6 : 0.4 - g * g * (3 - 2 * g)); t.y += e * 0.05 * naik; d.jinjit.L += e * (0.3 * naik + 0.35 * Math.max(0, 0.35 - (f < NAPAK ? f / NAPAK : 1)));
      }
      this.setang.parent!.updateMatrix(); this.setang.updateMatrix(); d.pegang[n].set(sisi * 0.194, ...pegangan).applyMatrix4(this.ukur.balik).applyMatrix4(this.setang.matrix).applyMatrix4(this.setang.parent!.matrix);
    }
  }
}
