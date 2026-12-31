import * as THREE from 'three';
import { N, PANJANG } from '../actors/gerak';
import type { Villager } from '../actors/villager';
import { SALURAN_AIR, walkHeight, type P2 } from '../world/layout';
import { Taburan, kotak, rakit, sapuLidi, silinder } from './kegiatan/benda';
import type { Npc } from './game';

// Alat di tangan warga yang bekerja: dibawa dari dalam rumah, dipakai di tempatnya, lalu dibawa pulang lagi. Ukuran dalam meter di koordinat badan orang dewasa: kiri = +x, depan = +z.
export type NamaAlat = 'cangkul' | 'arit' | 'karung' | 'pupuk' | 'jamu' | 'sayur' | 'sapu' | 'jahit' | 'cerita' | 'papan' | 'tampah' | 'bambu' | 'galah' | 'gembor' | 'rantang' | 'ember';
type Bagian = [THREE.BufferGeometry, number][];
const bola = (r: number, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(r, 10, 7).translate(x, y, z), KAYU = 0x9a6b3e, KAYU2 = 0xb98a55, BESI = 0x7d868b, HIJAU = 0x4f9a4a, ANYAM = 0xc49a5c;
const batangan = (r: number, dari: number, ke: number, seg = 7) => silinder(r, r * 0.9, ke - dari, 0, (dari + ke) / 2, 0, seg);
const lingkar = (r: number, n: number, y: number, warna: number[], fn: (x: number, z: number) => THREE.BufferGeometry): Bagian => Array.from({ length: n }, (_, i): Bagian[number] => { const a = i * 2.39996, q = r * Math.sqrt((i + 0.5) / n); return [fn(Math.cos(a) * q, Math.sin(a) * q).translate(0, y, 0), warna[i % warna.length]]; });
/** Pegangannya di titik nol, bagian yang bekerja ke bawah (-y), dan mukanya ke +z. */
const BENTUK = {
  cangkul: () => rakit([[batangan(0.017, -0.78, 0.3), KAYU2], [kotak(0.2, 0.012, 0.24, 0, -0.78, 0.11), BESI], [kotak(0.05, 0.06, 0.05, 0, -0.77, 0), 0x5f666b]]),
  arit: () => rakit([[batangan(0.015, -0.1, 0.06), KAYU], ...Array.from({ length: 7 }, (_, i): Bagian[number] => { const a = i * 0.33; return [kotak(0.006, 0.06, 0.03 - i * 0.003).rotateX(-a).translate(0, -0.12 - Math.sin(a) * 0.12, (1 - Math.cos(a)) * 0.14), BESI]; })]),
  /** Karung rumput, lehernya di titik nol. */
  karung: () => rakit([[bola(0.17).scale(1, 1.45, 0.85).translate(0, -0.29, 0), 0xd6c59c], [silinder(0.09, 0.035, 0.1, 0, -0.05), 0xc9b688], ...lingkar(0.06, 12, 0, [HIJAU, 0x6fb35a, 0x3f7f3e], (x, z) => new THREE.ConeGeometry(0.012, 0.16, 4).translate(x, 0.04, z))]),
  rumput: () => rakit(lingkar(0.025, 9, 0, [HIJAU, 0x6fb35a], (x, z) => new THREE.ConeGeometry(0.008, 0.24, 4).rotateX(z * 9).rotateZ(-x * 9).translate(x, 0.04, z))),
  /** Tali embernya di titik nol. */
  ember: () => rakit([[silinder(0.085, 0.115, 0.19, 0, -0.27, 0, 16), 0x3f7fb8], [silinder(0.12, 0.12, 0.018, 0, -0.17, 0, 16), 0x2f6496], [silinder(0.1, 0.1, 0.012, 0, -0.176, 0, 14), 0xe9e4d6], ...[-1, 1].map((s): Bagian[number] => [new THREE.CylinderGeometry(0.004, 0.004, 0.21, 5).rotateZ(s * 0.62).translate(s * 0.058, -0.085, 0), BESI])]),
  bakul: () => rakit([[silinder(0.13, 0.2, 0.2, 0, 0, 0, 18), ANYAM], [silinder(0.206, 0.206, 0.025, 0, 0.1, 0, 18), 0xa87f45], ...[[-0.09, -0.05, 0xc98a2c], [0.01, -0.09, 0x6b3a1e], [0.1, -0.04, 0xe0b04a], [-0.05, 0.05, 0x8a9a3c], [0.06, 0.06, 0xb5542c]].flatMap(([x, z, w]): Bagian => [[silinder(0.034, 0.034, 0.2, x, 0.14, z, 9), w], [silinder(0.03, 0.012, 0.05, x, 0.265, z, 8), w], [silinder(0.013, 0.013, 0.03, x, 0.3, z, 7), 0xf0e6cc]])]),
  selendang: () => rakit([[new THREE.TorusGeometry(0.2, 0.02, 5, 26).scale(0.98, 1.3, 1.3).rotateY(Math.PI / 2).rotateZ(-0.72), 0x8a5a9a]]),
  botol: () => rakit([[silinder(0.032, 0.032, 0.17, 0, -0.03, 0, 10), 0xc98a2c], [silinder(0.028, 0.012, 0.05, 0, 0.08, 0, 8), 0xc98a2c], [silinder(0.012, 0.012, 0.03, 0, 0.115, 0, 7), 0xf0e6cc]]),
  gelas: () => rakit([[silinder(0.024, 0.032, 0.08, 0, 0.01, 0, 12), 0xd9ecee], [silinder(0.022, 0.028, 0.05, 0, 0.002, 0, 12).scale(1.02, 1, 1.02), 0xd9a03c]]),
  sayur: () => rakit([[silinder(0.19, 0.27, 0.12, 0, 0, 0, 20), ANYAM], [silinder(0.276, 0.276, 0.02, 0, 0.06, 0, 20), 0xa87f45], ...lingkar(0.2, 14, 0.09, [HIJAU, 0x6fb35a, 0x3f8a3e, 0xd8483a, HIJAU, 0xe88a2c, 0x6a4a9a], (x, z) => bola(0.05, x, 0, z).scale(1, 0.85, 1)), [silinder(0.02, 0.026, 0.3, 0, 0, 0, 7).rotateZ(1.3).translate(0.04, 0.13, -0.09), 0xf4efe2]]),
  ikat: () => rakit([...lingkar(0.04, 9, 0, [HIJAU, 0x6fb35a, 0x3f8a3e], (x, z) => new THREE.SphereGeometry(0.035, 6, 5).scale(0.7, 1.9, 0.5).translate(x, 0.12, z)), [silinder(0.018, 0.024, 0.14, 0, 0, 0, 7), 0xa9cf7a], [silinder(0.026, 0.026, 0.014, 0, 0.02, 0, 8), 0xc49a5c]]),
  /** Kain yang dijahit; terlipat di lengan, lalu terhampar di pangkuan. */
  kain: () => rakit([[bola(0.2).scale(1, 0.2, 0.75), 0xe88aa8], [bola(0.15).scale(0.9, 0.24, 0.8).translate(0.09, 0.012, 0.05), 0xf3b6c4], [kotak(0.07, 0.012, 0.17).rotateY(0.4).translate(-0.12, 0.034, 0.03), 0xf6e6ea]]),
  jarum: () => rakit([[silinder(0.0022, 0.0022, 0.05, 0, 0.012, 0, 5), 0xdfe4e8], [silinder(0.0012, 0.0012, 0.12, 0, -0.07, 0, 4), 0xc8402f]]),
  buku: () => rakit([-1, 1].flatMap((s): Bagian => [[kotak(0.15, 0.008, 0.2).translate(s * 0.075, 0, 0).rotateZ(s * 0.22), 0x3a6ab0], [kotak(0.14, 0.012, 0.186).translate(s * 0.072, 0.009, 0).rotateZ(s * 0.22), 0xf6eed8], [kotak(0.09, 0.002, 0.07).translate(s * 0.075, 0.016, 0.03).rotateZ(s * 0.22), s > 0 ? 0xe2974c : 0x7fb36a]])),
  papan: () => rakit([[kotak(0.92, 0.03, 0.16), KAYU2], [kotak(0.93, 0.004, 0.03, 0, 0.0145, 0.03), 0xa87745], [kotak(0.93, 0.004, 0.012, 0, 0.0145, -0.045), 0xa87745]]),
  amplas: () => rakit([[kotak(0.09, 0.035, 0.06), KAYU], [kotak(0.092, 0.01, 0.062, 0, -0.02), 0x5a4a3a]]),
  tampah: () => rakit([[silinder(0.27, 0.3, 0.035, 0, 0, 0, 22), ANYAM], [new THREE.TorusGeometry(0.29, 0.014, 6, 26).rotateX(PI / 2).translate(0, 0.022, 0), 0xa87f45], ...lingkar(0.24, 22, 0.024, [0xf6ead0, 0xfaf1dc, 0xf0dfb8], (x, z) => silinder(0.042, 0.042, 0.007, x, 0, z, 9))]),
  kerupuk: () => rakit([[silinder(0.042, 0.042, 0.007, 0, 0, 0, 9), 0xfaf1dc]]),
  bambu: () => rakit([[batangan(0.034, -1.35, 0.85, 8), 0x9ab35a], ...[-1.05, -0.65, -0.25, 0.15, 0.55].map((y): Bagian[number] => [silinder(0.037, 0.037, 0.018, 0, y, 0, 8), 0x76903f])]),
  galah: () => rakit([[batangan(0.018, -1.25, 0.5), 0xc9b56a], [kotak(0.16, 0.018, 0.02, 0, -1.24, 0), 0xb08e4f], ...[-0.06, 0, 0.06].map((x): Bagian[number] => [silinder(0.006, 0.006, 0.09, x, -1.28, 0, 5), BESI])]),
  /** Pegangan gembornya di titik nol, corongnya ke +z. */
  gembor: () => rakit([[silinder(0.095, 0.095, 0.17, 0, -0.16, 0, 16), 0x5fae74], [silinder(0.098, 0.098, 0.014, 0, -0.075, 0, 16), 0x3f8a56], [new THREE.TorusGeometry(0.075, 0.01, 6, 14, Math.PI).rotateY(Math.PI / 2).translate(0, -0.075, 0), 0x3f8a56], [new THREE.CylinderGeometry(0.014, 0.022, 0.26, 8).rotateX(1.0).translate(0, -0.13, 0.19), 0x5fae74], [new THREE.CylinderGeometry(0.036, 0.016, 0.03, 10).rotateX(1.0).translate(0, -0.055, 0.31), 0x3f8a56]]),
  rantang: () => rakit([...[0, 1, 2].map((i): Bagian[number] => [silinder(0.07, 0.07, 0.066, 0, -0.27 + i * 0.07, 0, 14), i % 2 ? 0xf4efe2 : 0xd8483a]), [silinder(0.05, 0.07, 0.02, 0, -0.085, 0, 14), 0xf4efe2], ...[-1, 1].map((s): Bagian[number] => [kotak(0.012, 0.29, 0.02, s * 0.078, -0.15), BESI]), [kotak(0.165, 0.012, 0.02, 0, 0), KAYU]]),
  sapu: sapuLidi,
} satisfies Record<string, () => THREE.Mesh>;
export type Bentuk = keyof typeof BENTUK;
const cetakan = new Map<Bentuk, THREE.Mesh>();
/** Bentuknya dibuat sekali, lalu dipakai bersama. */
export function bentukAlat(k: Bentuk) { let m = cetakan.get(k); if (!m) cetakan.set(k, (m = BENTUK[k]())); const q = m.clone(); q.rotation.order = 'YXZ'; return q; }

const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); }, naikTurun = (a: number, b: number, c: number, d: number, t: number) => halus((t - a) / (b - a)) * (1 - halus((t - c) / (d - c))), PI = Math.PI;
/** Sasaran kedua tangan, arah alat (dari genggaman ke ujung kerjanya), arah mukanya, dan pose badan. */
class Sikap {
  R = new THREE.Vector3(); L = new THREE.Vector3(); wR = 0; wL = 0; arah = new THREE.Vector3(0, -1, 0); muka = new THREE.Vector3(0, 0, 1); pose = new Float32Array(PANJANG);
  kosong() { this.wR = this.wL = 0; this.R.set(-0.24, 0.68, 0.04); this.L.set(0.24, 0.68, 0.04); this.arah.set(0, -1, 0); this.muka.set(0, 0, 1); this.pose.fill(0); return this; }
  tangan(s: 'R' | 'L', x: number, y: number, z: number, w = 1) { this[s].set(x, y, z); if (s === 'R') this.wR = w; else this.wL = w; return this; }
  alat(x: number, y: number, z: number, mx = 0, my = 0, mz = 1) { this.arah.set(x, y, z).normalize(); this.muka.set(mx, my, mz); return this; }
  badan(dada: number, jongkok = 0, leher = 0, putar = 0) { this.pose[N.dada] = dada; this.pose[N.dada + 1] = putar; this.pose[N.leher] = leher; this.pose[N.jongkok] = jongkok; return this; }
  duduk(dada: number, leher = 0, putar = 0) { this.badan(dada, 0, leher, putar); this.pose[N.duduk] = 1; return this; }
  campur(a: Sikap, b: Sikap, k: number) { this.R.lerpVectors(a.R, b.R, k); this.L.lerpVectors(a.L, b.L, k); this.wR = a.wR + (b.wR - a.wR) * k; this.wL = a.wL + (b.wL - a.wL) * k; this.arah.lerpVectors(a.arah, b.arah, k).normalize(); this.muka.lerpVectors(a.muka, b.muka, k); for (let i = 0; i < PANJANG; i++) this.pose[i] = a.pose[i] + (b.pose[i] - a.pose[i]) * k; }
}
interface Cara {
  isi: Bentuk[]; /** Lama berpindah dari membawa ke mengerjakan (detik). */ lama?: number;
  bawa(s: Sikap, a: AlatWarga): void; kerja(s: Sikap, t: number, a: AlatWarga): void; /** Letak benda sesudah tangannya sampai. Tanpa ini, benda pertama ikut tangan kanan. */ susun?(a: AlatWarga, dt: number): void;
}
const [SERET, LIDI] = [0.56, 0.76], sapuan = (f: number) => { const u = f - Math.floor(f); return u < SERET ? -0.78 + 1.42 * halus(u / SERET) : 0.64 - 1.42 * halus((u - SERET) / (1 - SERET)); };
const dipundak = (s: Sikap) => s.tangan('R', -0.17, 1.06, 0.27).alat(0, 0.5, -0.86, 0, -0.86, -0.5);
const CARA: Record<NamaAlat, Cara> = {
  cangkul: {
    isi: ['cangkul'], bawa: dipundak,
    kerja: (s, t, a) => { const f = (t / 2.3) % 1, u = f < 0.5 ? 1 - halus(f / 0.5) : f < 0.66 ? halus((f - 0.5) / 0.16) : 1, tarik = naikTurun(0.68, 0.82, 0.9, 1, f), q = 1.0 - 1.95 * u, c = Math.cos(q), n = Math.sin(q), y = 1.12 - (0.5 - Math.max(-0.22, a.tanah(0.95)) * 0.7) * u + tarik * 0.05, z = 0.38 + 0.1 * u - tarik * 0.1; s.tangan('R', -0.06, y, z).tangan('L', 0.05, y - n * 0.27, z - c * 0.27).alat(0, n, c, 0, -c, n).badan(0.1 + 0.42 * u, 0.1 + 0.12 * u, -0.1 * u); },
  },
  arit: {
    isi: ['arit', 'rumput'], bawa: (s) => s.tangan('R', -0.25, 0.68, 0.08, 0.45).alat(0, -0.5, 0.86, 0, 0.86, 0.5),
    kerja: babat, susun: (a) => { a.pegang(0, 'R'); a.rumput(1); },
  },
  karung: {
    isi: ['arit', 'rumput', 'karung'], bawa: (s) => s.tangan('R', -0.25, 0.68, 0.08, 0.45).tangan('L', 0.13, 1.08, 0.24).alat(0, -0.5, 0.86, 0, 0.86, 0.5).badan(0.1),
    kerja: babat, susun: (a, dt) => { a.pegang(0, 'R'); a.rumput(1); if (a.sedang) a.isi = Math.min(1, a.isi + dt / 40); const m = a.benda[2], b = 0.45 + 0.55 * a.isi, y = 0.42 * b; m.scale.set(b, b, b); a.letak(2, a.lokal(0.13, 1.16, -0.2), -0.12, a.diTanah(0.52, 0.02, y), 0.05); },
  },
  pupuk: {
    isi: ['ember'], bawa: (s) => s.tangan('L', 0.25, 0.7, 0.03, 0.7),
    kerja: (s, t, a) => { const f = (t / 2.6) % 1, ambil = naikTurun(0, 0.18, 0.28, 0.42, f), lempar = naikTurun(0.38, 0.56, 0.68, 1, f); s.tangan('L', 0.14, 0.98, 0.27).tangan('R', -0.12 + 0.2 * ambil - 0.24 * lempar, 0.92 - 0.06 * ambil + 0.12 * lempar, 0.28 + 0.16 * lempar).badan(0.12 + ambil * 0.08, 0, 0.12 * ambil, -0.25 * lempar); a.siul = f > 0.46 && f < 0.6 ? 1 : 0; },
    susun: (a, dt) => { a.gantung(0, 'L'); a.tabur(dt, 0xe9e4d6, a.sedang && a.siul > 0); },
  },
  jamu: {
    isi: ['bakul', 'selendang', 'botol', 'gelas'], lama: 1.5, bawa: (s) => s.tangan('L', 0.09, 1.0, 0.2).badan(0.13),
    kerja: (s, t) => { const f = t % 9, tuang = naikTurun(1.2, 1.9, 3.6, 4.3, f), beri = naikTurun(4.6, 5.3, 7.6, 8.4, f); s.tangan('L', 0.09, 0.96, 0.33 + 0.12 * beri).tangan('R', -0.12 + 0.13 * tuang, 1.0 + 0.16 * tuang, 0.3 + 0.03 * tuang).alat(0.25 * tuang, -0.95 + 1.15 * tuang, -0.35 * tuang + 0.01).badan(0.1, 0, 0.14 * tuang); },
    susun: (a) => { a.punggung(0, 0, 0.98, -0.25); a.punggung(1, 0, 1.03, -0.02); a.pegang(2, 'R', a.k > 0.5); a.tegakkan(3, 'L', a.k > 0.5); },
  },
  sayur: {
    isi: ['sayur', 'ikat'], bawa: (s) => s.tangan('L', 0.23, 0.88, 0.26).tangan('R', -0.23, 0.88, 0.26).badan(-0.04),
    kerja: (s, t) => { const f = t % 5, tunjuk = naikTurun(0.7, 1.5, 3.2, 4, f); s.tangan('L', 0.24, 0.9, 0.24).tangan('R', -0.05 - 0.14 * tunjuk, 1.0 + 0.12 * tunjuk, 0.26 + 0.17 * tunjuk).alat(0, -1, -0.3).badan(0.02, 0, 0.1 * (1 - tunjuk)); },
    susun: (a) => { const m = a.benda[0]; a.lokal(0.07 * a.h, 0.87, 0.36, m.position); m.rotation.set(0.04, a.yaw, 0); a.pegang(1, 'R', a.k > 0.6 && a.t % 5 > 0.55 && a.t % 5 < 4.15); },
  },
  sapu: {
    isi: ['sapu'], bawa: (s) => s.tangan('R', -0.25, 0.7, 0.07, 0.6).alat(0, 0.3, 0.95),
    kerja: (s, t, a) => { const f = (t / 1.15) % 1, pinggang = sapuan(f + 0.07), lengan = sapuan(f + 0.03), lidi = sapuan(f + 0.98), naik = f < SERET ? 0 : Math.sin(((f - SERET) / (1 - SERET)) * PI) ** 1.5 * 0.13, y = 0.58 + naik * 0.35, tinggi = Math.min(LIDI * 0.95, y - a.tanah(0.7) - naik), maju = Math.sqrt(Math.max(0.04, LIDI ** 2 - tinggi ** 2)); s.tangan('R', -0.18 + lengan * 0.17, y, 0.36 - Math.abs(lengan) * 0.05).tangan('L', 0.2, 0.62, -0.06).alat(Math.sin(lidi) * maju, -tinggi, Math.cos(lidi) * maju).badan(0.5, 0.14, -0.05, pinggang * 0.3); s.pose[N.pinggul + 1] = pinggang * 0.12; s.pose[N.leher + 1] = -pinggang * 0.2; s.pose[N.geser] = pinggang * 0.03; },
  },
  jahit: {
    isi: ['kain', 'jarum'], lama: 1.3, bawa: (s) => s.tangan('L', 0.12, 0.9, 0.22).tangan('R', -0.1, 0.88, 0.24),
    kerja: (s, t) => { const f = (t / 2.4) % 1, tarik = naikTurun(0.22, 0.6, 0.7, 0.98, f); s.duduk(0.3, 0.28).tangan('L', 0.1, 0.42, 0.27).tangan('R', -0.03 - 0.19 * tarik, 0.44 + 0.17 * tarik, 0.27 + 0.02 * tarik).alat(-0.4 + 1.1 * tarik, -0.9, 0); },
    susun: (a) => { const m = a.benda[0]; a.lokal(0.02, 0.9 - 0.52 * a.h, 0.24 + 0.05 * a.h, m.position); m.rotation.set(0.1 * a.h, a.yaw, 0); const b = 0.72 + 0.5 * a.h; m.scale.set(b, 1, b); a.pegang(1, 'R', a.k > 0.85); },
  },
  cerita: {
    isi: ['buku'], lama: 1.3, bawa: (s) => s.tangan('L', 0.13, 0.94, 0.22).tangan('R', -0.13, 0.94, 0.22),
    kerja: (s, t) => { const f = t % 7, tunjuk = naikTurun(2.2, 3, 4.6, 5.4, f); s.duduk(0.14, 0.18 - 0.22 * tunjuk, 0.2 * Math.sin(t * 0.5)).tangan('L', 0.13, 0.46, 0.27).tangan('R', -0.13 - 0.14 * tunjuk, 0.46 + 0.2 * tunjuk, 0.27 + 0.05 * tunjuk); },
    susun: (a) => { const m = a.benda[0]; a.lokal(0, 0.95 - 0.48 * a.h, 0.25 + 0.03 * a.h, m.position); m.rotation.set(-0.5, a.yaw, 0); },
  },
  papan: {
    isi: ['papan', 'amplas'], lama: 1.4, bawa: (s) => s.tangan('R', -0.27, 0.72, 0.06),
    kerja: (s, t) => { const g = Math.sin(t * 4.2) * 0.15 * (t % 9 < 7 ? 1 : 0.1); s.duduk(0.34, 0.2, g * 0.5).tangan('L', 0.25, 0.47, 0.32).tangan('R', -0.12 + g, 0.51, 0.32); },
    susun: (a) => { const m = a.benda[0]; a.lokal(-0.29 * (1 - a.h), 0.75 - 0.32 * a.h, 0.04 + 0.29 * a.h, m.position); m.rotation.set((1 - a.h) * (PI / 2), a.yaw + (1 - a.h) * (PI / 2), 0); const b = a.benda[1]; b.visible = a.k > 0.6; a.tapak('R', b.position); b.position.y -= 0.035; b.rotation.set(0, a.yaw, 0); },
  },
  tampah: {
    isi: ['tampah', 'kerupuk'], lama: 1.2, bawa: (s) => s.tangan('L', 0.27, 0.9, 0.3).tangan('R', -0.27, 0.9, 0.3).badan(-0.05),
    kerja: (s, t) => { const f = (t / 2.2) % 1, balik = naikTurun(0.2, 0.42, 0.5, 0.75, f), i = Math.floor(t / 2.2), x = Math.sin(i * 2.1) * 0.14, z = 0.46 + Math.cos(i * 1.7) * 0.08; s.tangan('L', 0.22, 0.66, 0.34).tangan('R', x - 0.03, 0.56 + 0.13 * balik, z).alat(Math.cos(balik * PI), Math.sin(balik * PI), 0).badan(0.62, 0.08, 0.05); },
    susun: (a) => { a.letak(0, a.lokal(0, 0.9, 0.38), 0, a.diTanah(0, 0.52, TINGGI_PARA + 0.02), 0); const f = (a.t / 2.2) % 1; a.pegang(1, 'R', a.k > 0.95 && f > 0.16 && f < 0.78); },
  },
  bambu: {
    isi: ['bambu'], lama: 1, bawa: (s, a) => { if (a.punya > 0) s.tangan('R', -0.17, 1.13, 0.3, a.punya).alat(0, 0.12, -1); },
    kerja: (s, _t, a) => { const q = a.punya, r = 1 - q; s.tangan('R', -0.3 + 0.13 * q, 0.3 + 0.83 * q, 0.2 + 0.1 * q).tangan('L', 0.18 * q - 0.12 * r, 0.32 + 0.4 * q, 0.42 - 0.3 * q, r).alat(0, 0.12, -1).badan(0.75 * r, 0.78 * r, 0.1 * r); },
    susun: (a) => a.pikul(),
  },
  galah: {
    isi: ['galah'], bawa: (s) => s.tangan('R', -0.17, 1.1, 0.29).alat(0, 0.3, -0.95),
    kerja: (s, t) => { const g = Math.sin(t * 1.5), q = 0.98 - g * 0.1; s.tangan('R', -0.05, 0.86 - g * 0.05, 0.34 + g * 0.08).tangan('L', 0.06, 1.06 - g * 0.04, 0.16 + g * 0.07).alat(Math.sin(t * 0.5) * 0.16, -Math.sin(q), Math.cos(q)).badan(0.2 + g * 0.07, 0.1, 0.15); },
  },
  gembor: {
    isi: ['gembor'], bawa: (s) => s.tangan('R', -0.26, 0.68, 0.05, 0.8),
    kerja: (s, t) => { const g = Math.sin(t * 0.8); s.tangan('R', -0.1 + g * 0.16, 0.86, 0.36).tangan('L', 0.24, 0.72, 0.02, 0.3).badan(0.22, 0.04, 0.16, g * 0.2); },
    susun: (a, dt) => { const m = a.benda[0]; a.tapak('R', m.position); m.rotation.set(0.62 * a.h, a.yaw, 0); a.tabur(dt, 0xa9d8ea, a.sedang && a.h > 0.9, true); },
  },
  rantang: { isi: ['rantang'], bawa: (s) => s.tangan('R', -0.26, 0.69, 0.05, 0.75), kerja: (s) => s.tangan('R', -0.24, 0.72, 0.1), susun: (a) => a.gantung(0, 'R') },
  ember: { isi: ['ember'], bawa: (s) => s.tangan('R', -0.26, 0.69, 0.05, 0.75), kerja: (s) => s.tangan('R', -0.26, 0.69, 0.06), susun: (a) => a.gantung(0, 'R') },
};
/** Berjongkok membabat rumput: tangan kiri menggenggam rumpunnya, aritnya ditarik, lalu rumputnya ditaruh di samping. */
function babat(s: Sikap, t: number) { const f = (t / 2.4) % 1, tarik = halus((f - 0.25) / 0.2) * (1 - halus((f - 0.6) / 0.35)), sisih = naikTurun(0.48, 0.7, 0.8, 1, f); s.tangan('L', 0.1 + 0.24 * sisih, 0.24 + 0.1 * Math.sin(PI * sisih), 0.46 - 0.16 * sisih).tangan('R', -0.3 + 0.26 * tarik, 0.2, 0.42).alat(0.35 + 0.5 * tarik, -0.12, 0.85 - 0.4 * tarik, 0.8, 0, -0.5).badan(0.62, 0.95, -0.15, 0.12 * tarik); }

/** Tinggi para-para bambu tempat tampah dijemur. */
export const TINGGI_PARA = 0.44;
export const paraPara = () => rakit([...[-0.26, 0.26].flatMap((x) => [-0.2, 0.2].map((z): Bagian[number] => [silinder(0.018, 0.018, TINGGI_PARA - 0.02, x, (TINGGI_PARA - 0.02) / 2, z, 6), 0xb08e4f])), ...[-0.2, -0.1, 0, 0.1, 0.2].map((z): Bagian[number] => [new THREE.CylinderGeometry(0.014, 0.014, 0.66, 6).rotateZ(PI / 2).translate(0, TINGGI_PARA - 0.015, z), 0xc9b56a])]);
/** Tumpukan bambu yang sudah dipotong. Yang dipikul diambil dari atasnya. */
export const tumpukanBambu = () => rakit([-0.09, 0, 0.09].map((x, i): Bagian[number] => [new THREE.CylinderGeometry(0.034, 0.034, 2.2, 8).rotateX(PI / 2).translate(x, 0.036, i * 0.06), [0x9ab35a, 0x8aa84e, 0xa9bd68][i]]));
const BAWAH = new THREE.Vector3(0, -1, 0), V = new THREE.Vector3(), W = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), A = new Sikap(), B = new Sikap(), C = new Sikap();
const beda = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class AlatWarga {
  readonly benda: THREE.Mesh[]; /** 0 = dibawa, 1 = dikerjakan. */ k = 0; /** `k` yang dihaluskan. */ h = 0; t = 0; sedang = false; isi = 0; siul = 0; /** Bambunya: 0 di tumpukan, 1 di pundak. */ punya = 0; private ambil = false; private cara: Cara; private n!: Npc; private c!: Villager; private kabur = true; private butir: Taburan | null = null; private butirT = 0; private noda = 0;
  /** Letak benda yang ditaruh, di dunia. */ private taruh = new THREE.Vector3(); private taruhYaw = 0; private tetap = false;
  constructor(readonly jenis: NamaAlat) { this.cara = CARA[jenis]; this.benda = this.cara.isi.map(bentukAlat); }
  get yaw() { return this.c.root.rotation.y; }
  /** Alatnya belum diangkat lagi: jangan berangkat dulu. */
  get belumBeres() { return !this.kabur && (this.k > 0 || (this.jenis === 'bambu' && this.ambil !== this.punya > 0.5)); }
  buang() { for (const b of this.benda) b.removeFromParent(); this.butir?.buang(); this.butir = null; }
  /** Tidak terlihat: frame berikutnya langsung ke keadaan yang seharusnya. */
  simpan() { if (this.kabur) return; this.kabur = true; for (const b of this.benda) b.visible = false; if (this.butir) this.butir.mesh.visible = false; }
  /** Bambunya sudah diambil (`ya`) atau sudah ditaruh. */
  bawaBambu(ya: boolean, langsung = false) { this.ambil = ya; if (langsung || this.kabur) this.punya = +ya; }
  /** Sesudah badannya digerakkan. `kerja` = sedang memakainya di tempatnya; `jeda` = badannya dipakai obrolan, gerak kerjanya menunggu. */
  update(dt: number, n: Npc, kerja: boolean, jeda = false) {
    const c = (this.c = n.c), r = c.root; this.n = n; if (!r.parent) return; if (this.benda[0].parent !== r.parent) for (const b of this.benda) r.parent.add(b);
    if (this.kabur) { this.kabur = false; this.k = +kerja; this.tetap = false; this.punya = +this.ambil; for (const b of this.benda) b.visible = true; } if (this.butir) this.butir.mesh.visible = true;
    const lama = this.cara.lama ?? 0.8; if (!jeda) { this.k = Math.max(0, Math.min(1, this.k + (kerja ? dt : -dt) / lama)); if (this.k > 0.9) this.t += dt; else if (!this.k) this.t = 0; if (this.jenis === 'bambu' && this.k >= 1) this.punya = Math.max(0, Math.min(1, this.punya + (this.ambil ? dt : -dt) / 1.4)); }
    this.sedang = kerja && !jeda && this.k > 0.9; this.h = halus(this.k); const { h } = this, s = C;
    this.cara.bawa(A.kosong(), this); if (h > 0) { this.cara.kerja(B.kosong(), this.t, this); if (this.jenis === 'jamu') this.lewatBakul(s, h); else s.campur(A, B, h); } else s.campur(A, A, 0);
    if (h > 0) c.lakon(s.pose); else if (s.pose[N.dada]) c.lakon(s.pose); r.updateMatrixWorld(true); Q.copy(r.quaternion); W.copy(s.arah).applyQuaternion(Q);
    for (const m of ['R', 'L'] as const) { const w = m === 'R' ? s.wR : s.wL; if (w > 0.004) { c.genggam(m, Math.min(1, w * 1.5)); c.raih(m, r.localToWorld(V.copy(s[m])), w, m === 'R' && !this.cara.susun ? W : null); } }
    if (this.cara.susun) this.cara.susun(this, dt); else this.pegang(0, 'R'); if (this.butir) this.butir.update(dt);
  }
  /** Botol dan gelasnya diambil dari bakul di punggung: tangannya lewat samping badan dulu. */
  private lewatBakul(s: Sikap, h: number) { const u = h < 0.5 ? halus(h * 2) : halus(h * 2 - 1); if (h < 0.5) { s.campur(A, B, h); s.R.lerpVectors(A.R, V.set(-0.27, 0.98, -0.16), u); s.L.lerpVectors(A.L, V.set(0.27, 0.96, -0.14), u); s.wR = u; } else { s.campur(A, B, h); s.R.lerpVectors(V.set(-0.27, 0.98, -0.16), B.R, u); s.L.lerpVectors(V.set(0.27, 0.96, -0.14), B.L, u); s.wR = s.wL = 1; } }

  // ---------- menaruh benda ----------
  tapak(m: 'L' | 'R', v: THREE.Vector3) { return this.c.telapakTangan(m, v); }
  lokal(x: number, y: number, z: number, v = X) { return this.c.root.localToWorld(v.set(x, y, z)); }
  /** Tinggi tanah `maju` meter di depannya, dihitung dari kakinya. */
  tanah(maju: number) { const { n } = this; return walkHeight(n.x + Math.sin(n.yaw) * maju, n.z + Math.cos(n.yaw) * maju) - this.c.root.position.y; }
  /** Titik di tanah di sekitar tempat kerjanya. Tidak ikut kalau badannya menoleh. */
  diTanah(kiri: number, maju: number, naik: number, v = Y) { if (!this.tetap) { const { n } = this, s = Math.sin(n.yaw), c = Math.cos(n.yaw), x = n.x + s * maju + c * kiri, z = n.z + c * maju - s * kiri; this.taruh.set(x, walkHeight(x, z) + naik, z); this.taruhYaw = n.yaw; if (this.k > 0) this.tetap = true; } if (!this.k) this.tetap = false; return v.copy(this.taruh); }
  /** Benda ke-`i` berpindah dari letak bawaannya ke tanah, sedikit melengkung. */
  letak(i: number, bawa: THREE.Vector3, rx: number, tanah: THREE.Vector3, rx2: number) { const m = this.benda[i], h = this.h; m.position.lerpVectors(bawa, tanah, h); m.position.y += Math.sin(PI * h) * 0.06; m.rotation.set(rx + (rx2 - rx) * h, this.yaw + beda(this.taruhYaw, this.yaw) * h, 0); }
  /** Digenggam: ujungnya ke arah alat, mukanya ke `muka`. */
  pegang(i: number, sisi: 'L' | 'R', tampak = true) {
    const m = this.benda[i]; m.visible = tampak; if (!tampak) return; this.tapak(sisi, m.position); Y.copy(C.arah).applyQuaternion(Q).negate(); Z.copy(C.muka).applyQuaternion(Q); X.crossVectors(Y, Z); if (X.lengthSq() < 1e-4) { m.quaternion.setFromUnitVectors(BAWAH, Y.negate()); return; } X.normalize(); Z.crossVectors(X, Y); m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  /** Tergantung lurus ke bawah dari tangannya, sedikit berayun. */
  gantung(i: number, sisi: 'L' | 'R') { const m = this.benda[i]; this.tapak(sisi, m.position); m.rotation.set(this.n.jalan ? Math.sin(this.c.root.position.x * 4 + this.c.root.position.z * 4) * 0.08 : 0, this.yaw, 0); }
  tegakkan(i: number, sisi: 'L' | 'R', tampak: boolean) { const m = this.benda[i]; m.visible = tampak; this.tapak(sisi, m.position); m.rotation.set(0, this.yaw, 0); }
  /** Menempel di punggung, ikut condong dan naik turun badannya. */
  punggung(i: number, x: number, y: number, z: number) { const m = this.benda[i], b = this.c; b.bahu('L', V); b.bahu('R', W); V.add(W).multiplyScalar(0.5); this.lokal(x, y, z, W); const d = this.lokal(0, 1.16, 0, X); m.position.copy(W).add(V).sub(d); m.rotation.set(0.12, this.yaw, 0); }
  /** Rumpun yang baru dibabat di tangan kiri: muncul dari rerumputan dan hilang lagi di dalamnya. */
  rumput(i: number) { const m = this.benda[i], f = (this.t / 2.4) % 1, b = this.k > 0.9 ? naikTurun(0.02, 0.2, 0.84, 0.96, f) : 0; m.visible = b > 0.02; if (!m.visible) return; this.tapak('L', m.position); m.scale.setScalar(b); m.rotation.set(0.15, this.yaw, 0); }
  /** Bambu di pundak, atau di antara pundak dan tumpukannya. */
  pikul() { const m = this.benda[0], q = halus(this.punya), t = this.tumpukan; m.visible = this.punya > 0; if (!m.visible) return; this.pegang(0, 'R'); if (q < 1 && t) { V.copy(m.position); Q.copy(m.quaternion); m.position.set(t.x + Math.sin(t.yaw) * 0.25, walkHeight(t.x, t.z) + 0.1, t.z + Math.cos(t.yaw) * 0.25).lerp(V, q); m.rotation.set(-PI / 2, t.yaw + PI, 0); m.quaternion.slerp(Q, q); } }
  /** Tumpukan bambu di tempat ia berdiri sekarang. */ tumpukan: (P2 & { yaw: number }) | null = null;
  /** Pupuk yang ditebar, atau air dari gembor. */
  tabur(dt: number, warna: number, ya: boolean, air = false) {
    if (!ya) return; if (!this.butir) this.butir = new Taburan(this.c.root.parent as THREE.Scene, new THREE.IcosahedronGeometry(air ? 0.011 : 0.008, 0), warna, 48); if ((this.butirT -= dt) > 0) return; this.butirT = air ? 0.05 : 0.035;
    if (air) { V.set(0, -0.09, 0.33).applyQuaternion(this.benda[0].quaternion).add(this.benda[0].position); this.butir.lempar(V.x, V.y, V.z, this.yaw, 2, 0.5, walkHeight(V.x, V.z)); } else { this.tapak('R', V); this.butir.lempar(V.x, V.y, V.z, this.yaw - 0.3, 3, 2.4, Math.max(SALURAN_AIR, walkHeight(V.x + Math.sin(this.yaw) * 1.5, V.z + Math.cos(this.yaw) * 1.5))); }
  }
  /** Kaki petani makin berlumpur selama bekerja di sawah. */
  kotor(dt: number) {
    if (this.noda >= 1 || !this.sedang) return; const lalu = Math.floor(this.noda * 8); this.noda = Math.min(1, this.noda + dt / 20); const k = Math.floor(this.noda * 8); if (k === lalu) return;
    const g = this.c.mesh.geometry, w = g.attributes.color as THREE.BufferAttribute, w0 = (g.userData.warnaAsli ??= (w.array as Uint16Array).slice()) as Uint16Array; let v = 0;
    for (const [nama, jumlah] of g.userData.bagian as [string, number][]) { if (nama === 'dewasa_kaki' || nama === 'dewasa_sandal') for (let i = v; i < v + jumlah; i++) for (let j = 0; j < 3; j++) (w.array as Uint16Array)[i * 4 + j] = w0[i * 4 + j] + (LUMPUR[j] * 65535 - w0[i * 4 + j]) * (k / 8) * 0.85; v += jumlah; } w.needsUpdate = true;
  }
}
const LUMPUR = new THREE.Color(0x5a4026).toArray();
