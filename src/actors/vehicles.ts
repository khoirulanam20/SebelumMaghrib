import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { part } from './character';
import { nightMat, soft } from '../core/materials';
import { Villager } from './villager';
import { PENGENDARA } from './warga';
import { Kawanan, Rakit, type Cat } from '../core/rakit';
import { DESA } from '../world/layout';
import { dekatDi, titikPada, type Jalur } from '../world/jalur.ts';
import { Loop } from '../core/audio';

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

export function makeBike() {
  const g = new THREE.Group(), spin: THREE.Object3D[] = [];
  const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number, r = 0.022) => {
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), L = a.distanceTo(b);
    const m = part(g, new THREE.CylinderGeometry(r, r, L, 8), c); m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  };
  const red = 0xe23b36, steel = 0xc9d0d6;
  for (const z of [-0.45, 0.48]) {
    const w = new THREE.Group(); w.position.set(0, 0.25, z); g.add(w); spin.push(w);
    part(w, new THREE.TorusGeometry(0.22, 0.03, 8, 22).rotateY(Math.PI / 2), 0x26262b);
    for (let i = 0; i < 4; i++) { const s = part(w, new THREE.CylinderGeometry(0.006, 0.006, 0.42, 4), steel, 0, 0, 0, false); s.rotation.x = (i * Math.PI) / 4; }
  }
  bar(0, 0.25, -0.45, 0, 0.27, -0.05, red); bar(0, 0.27, -0.05, 0, 0.6, 0.32, red); bar(0, 0.55, -0.18, 0, 0.6, 0.32, red);
  bar(0, 0.27, -0.05, 0, 0.62, -0.2, red); bar(0, 0.25, -0.45, 0, 0.55, -0.18, red);
  bar(0, 0.25, 0.48, 0, 0.8, 0.3, steel); bar(-0.23, 0.82, 0.24, 0.23, 0.82, 0.24, steel);
  for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(0.028, 0.028, 0.1, 8).rotateZ(Math.PI / 2), 0x222222, s * 0.23, 0.82, 0.24);
  const seat = part(g, new THREE.SphereGeometry(0.1, 12, 8), 0x222222, 0, 0.64, -0.2); seat.scale.set(0.8, 0.4, 1.3);
  const basket = part(g, box(0.3, 0.18, 0.2), 0xf0d9a4, 0, 0.72, 0.46); basket.castShadow = true;
  return { root: g, roll(d: number) { for (const w of spin) w.rotation.x += d / 0.25; } };
}

type Kind = 'angkot' | 'keluarga' | 'sedan' | 'motor';
type V3 = [number, number, number];
type Sisi = [number, number][];
const DEBU = new THREE.Color(0x9a8260), KACA0 = new THREE.Color(0x24343c), KACA1 = new THREE.Color(0x8fb4bf), HITAM = 0x24262a, KROM = 0xc4cad0, KARET = 0x1f2023;
/** Cat bodi: sedikit lebih gelap ke bawah, dan berdebu tanah di dekat roda. */
const cat = (warna: number): Cat => { const w = new THREE.Color(warna); return (_x, y, _z, c) => { c.copy(w).multiplyScalar(0.86 + 0.14 * Math.min(1, y / 1.3)).lerp(DEBU, 0.45 * (1 - THREE.MathUtils.smoothstep(y, 0.25, 0.75))); }; };

/** Bentuk satu mobil. Semua `sisi` adalah gambar dari samping: titik [z, y], depan = +z. */
interface Mobil { w: number; badan: Sisi; kaca: Sisi; atap: Sisi; pilar: Sisi[]; depan: Sisi; belakang: Sisi; roda: [number, number]; r: number; pintu: number[]; lampu: V3; ekor: V3; bumper: [number, number, number]; ramping: number }
const ANGKOT: Mobil = {
  w: 1.62, r: 0.29, roda: [1.18, -1.22], ramping: 0.13,
  badan: [[-1.86, 0.36], [-1.92, 0.7], [-1.9, 1.08], [1.48, 1.08], [1.8, 0.98], [1.93, 0.72], [1.92, 0.36]],
  kaca: [[-1.86, 1.04], [-1.78, 1.78], [0.88, 1.8], [1.44, 1.04]], atap: [[-1.86, 1.74], [-1.74, 1.9], [0.6, 1.94], [0.94, 1.78], [0.9, 1.74]],
  pilar: [[[-0.55, 1.04], [-0.55, 1.78], [-0.43, 1.78], [-0.43, 1.04]], [[0.42, 1.04], [0.42, 1.78], [0.54, 1.78], [0.54, 1.04]]],
  depan: [[1.38, 1.04], [0.8, 1.8], [0.92, 1.8], [1.5, 1.04]], belakang: [[-1.91, 1.04], [-1.83, 1.78], [-1.68, 1.78], [-1.74, 1.04]],
  pintu: [0.48], lampu: [0.58, 0.74, 1.9], ekor: [0.7, 0.82, -1.92], bumper: [0.42, 1.92, -1.9],
};
const KELUARGA: Mobil = {
  w: 1.66, r: 0.32, roda: [1.38, -1.28], ramping: 0.16,
  badan: [[-2.08, 0.4], [-2.14, 0.75], [-2.1, 1.1], [0.98, 1.1], [1.95, 0.98], [2.12, 0.84], [2.14, 0.4]],
  kaca: [[-2.06, 1.06], [-1.88, 1.66], [0.28, 1.68], [0.98, 1.06]], atap: [[-1.98, 1.62], [-1.82, 1.77], [0.1, 1.8], [0.36, 1.66], [0.3, 1.62]],
  pilar: [[[-1.16, 1.06], [-1.12, 1.66], [-1.02, 1.66], [-1.04, 1.06]], [[-0.22, 1.06], [-0.22, 1.66], [-0.1, 1.66], [-0.1, 1.06]]],
  depan: [[0.9, 1.06], [0.2, 1.68], [0.32, 1.68], [1.04, 1.06]], belakang: [[-2.11, 1.06], [-1.93, 1.66], [-1.76, 1.66], [-1.88, 1.06]],
  pintu: [-0.16, -1.08, 0.86], lampu: [0.6, 0.78, 2.1], ekor: [0.72, 0.9, -2.12], bumper: [0.46, 2.14, -2.14],
};
const SEDAN: Mobil = {
  w: 1.66, r: 0.3, roda: [1.3, -1.28], ramping: 0.24,
  badan: [[-2.02, 0.36], [-2.1, 0.66], [-2.05, 0.94], [-1.35, 1.0], [0.85, 0.98], [1.9, 0.84], [2.1, 0.68], [2.08, 0.36]],
  kaca: [[-1.5, 0.95], [-0.95, 1.4], [0.12, 1.42], [0.86, 0.95]], atap: [[-1.06, 1.36], [-0.86, 1.46], [0, 1.48], [0.2, 1.4], [0.12, 1.36]],
  pilar: [[[-0.36, 0.95], [-0.36, 1.4], [-0.25, 1.4], [-0.25, 0.95]]],
  depan: [[0.77, 0.95], [0.04, 1.42], [0.16, 1.42], [0.92, 0.95]], belakang: [[-1.56, 0.95], [-1.01, 1.4], [-0.78, 1.4], [-1.18, 0.95]],
  pintu: [-0.3, 0.72, -1.12], lampu: [0.58, 0.66, 2.06], ekor: [0.6, 0.76, -2.07], bumper: [0.4, 2.1, -2.09],
};

/** Ban motor ikut badan karena bentuknya sama saat berputar; yang diputar hanya peleknya. */
const ban = (r: Rakit, x: number, y: number, z: number, jari: number, tebal: number) => r.tambah(new THREE.TorusGeometry(jari - tebal, tebal, 8, 22), KARET, [x, y, z], [0, Math.PI / 2, 0], [tebal > 0.06 ? 1.25 : 1, 1, 1]);
/** Pelat nomor hitam awal 2000-an: dua baris huruf putih. */
const pelat = (r: Rakit, y: number, z: number, w = 0.42) => { const s = Math.sign(z); r.kotak(w, w * 0.36, 0.02, 0, y, z, 0x15161a); for (let i = 0; i < 6; i++) r.kotak(w * 0.09, w * 0.15, 0.006, (i - 2.5) * w * 0.145, y + w * 0.04, z + s * 0.012, 0xf2f2ee); r.kotak(w * 0.3, w * 0.05, 0.006, 0, y - w * 0.12, z + s * 0.012, 0xf2f2ee); };

/** Lengkung lubang roda di sekitar poros (z, y), dari depan ke belakang, mulai setinggi `bawah`. */
const lengkung = (z: number, y: number, R: number, bawah: number): Sisi => { const a = Math.asin((bawah - y) / R); return Array.from({ length: 15 }, (_, i) => { const q = a + (i / 14) * (Math.PI - 2 * a); return [z + Math.cos(q) * R, y + Math.sin(q) * R]; }); };
/** Jari-jari model roda mobil di pelek(); tiap mobil memperbesarnya sesuai ukuran bannya. */
const RODA = 0.3;

function bentukMobil(m: Mobil, warna: number, angkot: boolean) {
  const r = new Rakit(), c = cat(warna), h = m.w / 2, y0 = m.kaca[0][1], ramping = (v: THREE.Vector3) => { v.x *= 1 - m.ramping * Math.max(0, v.y - y0); };
  const kaca: Cat = (_x, y, z, q) => { q.copy(KACA0).lerp(KACA1, THREE.MathUtils.smoothstep(y + z * 0.06, y0, y0 + 0.75)); };
  // lubang roda dipotong dari badan, jadi rodanya terpisah dan kolongnya terbuka
  const bawah = m.badan[0][1], R = m.r + 0.045, lubang = m.roda.map((z) => lengkung(z, m.r, R, bawah));
  const diAtasRoda = (z: number) => Math.max(0.44, ...m.roda.map((q) => (Math.abs(z - q) < R + 0.06 ? m.r + Math.sqrt((R + 0.06) ** 2 - (z - q) ** 2) : 0)));
  r.papan([...m.badan, ...lubang.flat()], m.w, c, { tumpul: 0.06 }); r.papan(m.kaca, m.w - 0.1, kaca, { ubah: ramping }); r.papan(m.atap, m.w - 0.02, c, { tumpul: 0.05, ubah: ramping });
  for (const q of m.pilar) r.papan(q, m.w - 0.06, c, { ubah: ramping });
  for (const q of [m.depan, m.belakang]) for (const s of [-1, 1]) r.papan(q, 0.09, c, { x: s * (h - 0.075), ubah: ramping });
  // karet di bawah kaca, celah pintu, dan gagangnya
  const [zb, zd] = [m.kaca[0][0], m.kaca[m.kaca.length - 1][0]]; r.kotak(m.w + 0.008, 0.025, zd - zb - 0.12, 0, y0 + 0.02, (zb + zd) / 2, HITAM);
  for (const z of m.pintu) { const y = diAtasRoda(z); r.kotak(m.w + 0.006, y0 - 0.02 - y, 0.014, 0, (y0 - 0.02 + y) / 2, z, 0x3a3432); }
  for (const z of m.pintu.slice(0, 2)) for (const s of [-1, 1]) r.kotak(0.03, 0.03, 0.13, s * (h + 0.012), y0 - 0.14, z + 0.14, HITAM);
  // sisi dalam lubang roda, rangka, gardan, dan karet lumpur
  for (const q of lubang) r.papan(q, m.w - 0.48, 0x17181b);
  for (const s of [-1, 1]) { r.kotak(0.09, 0.1, m.roda[0] - m.roda[1] + 0.9, s * 0.36, bawah - 0.04, (m.roda[0] + m.roda[1]) / 2, 0x202225); r.kotak(0.2, 0.2, 0.012, s * (h - 0.12), bawah - 0.08, m.roda[1] - R - 0.05, 0x1b1c1f); }
  for (const z of m.roda) r.ruas([-h + 0.2, m.r, z], [h - 0.2, m.r, z], 0.032, 0x3a3d41); r.bola(0.1, 0, m.r, m.roda[1], 0x34373b);
  // muka dan buritan
  const [yb, zf, zr] = m.bumper; for (const z of [zf, zr]) { r.papan([[z - 0.09, yb - 0.09], [z - 0.09, yb + 0.08], [z + 0.09, yb + 0.08], [z + 0.09, yb - 0.09]], m.w + 0.04, angkot ? 0xd9d9d4 : 0x3c3f43, { tumpul: 0.03 }); pelat(r, yb + (z > 0 ? 0 : 0.02), z + Math.sign(z) * 0.1); }
  const [lx, ly, lz] = m.lampu; r.kotak(lx * 2 - 0.36, 0.13, 0.05, 0, ly, lz, 0x1d1f22); for (let i = 0; i < 3; i++) r.kotak(lx * 2 - 0.38, 0.012, 0.06, 0, ly - 0.045 + i * 0.045, lz + 0.004, KROM);
  for (const s of [-1, 1]) {
    r.tambah(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 18), KROM, [s * lx, ly, lz], [Math.PI / 2, 0, 0]); r.bola(0.105, s * lx, ly, lz + 0.03, 0xf4f1dc, [1, 1, 0.4]);
    r.kotak(0.08, 0.13, 0.08, s * (lx + 0.17), ly, lz - 0.03, 0xe58a2a);
    const [ex, ey, ez] = m.ekor; r.kotak(0.15, 0.2, 0.06, s * ex, ey, ez, 0xb3201d); r.kotak(0.15, 0.07, 0.065, s * ex, ey - 0.13, ez, 0xe58a2a);
    // spion di tangkai
    const zs = zd - 0.18; r.ruas([s * (h - 0.04), y0 + 0.06, zs], [s * (h + 0.1), y0 + 0.1, zs + 0.03], 0.014, HITAM, 5); r.kotak(0.13, 0.16, 0.06, s * (h + 0.14), y0 + 0.15, zs + 0.03, HITAM);
  }
  // wiper rebah di kaca depan
  const [za, ya] = m.kaca[2], miring = Math.atan2(zd - za, ya - y0); for (const x of [-0.45, 0.2]) r.kotak(0.5, 0.02, 0.02, x, y0 + 0.1, zd - 0.1 * Math.tan(miring) + 0.025, HITAM, [-miring, 0, 0.12]);
  r.ruas([-h + 0.35, 0.27, zr + 0.25], [-h + 0.35, 0.27, zr - 0.08], 0.03, 0x77797c, 7);
  if (angkot) {
    // pintu geser terbuka di sisi trotoar (kiri), bangku penumpang, garis kuning, dan papan trayek
    r.kotak(0.02, 1.28, 0.82, h + 0.002, 1.08, -0.02, 0x1b1a1a); r.kotak(0.03, 0.09, 0.74, h + 0.004, 0.72, -0.02, 0x7d3b35); r.kotak(0.12, 0.05, 0.8, h + 0.02, 0.4, -0.02, 0x54575b);
    const zr0 = m.roda[1], potong = lengkung(zr0, m.r, R + 0.03, 0.41).filter(([z]) => z > -1.3);
    r.papan([[-0.46, 1.07], [-0.46, 0.41], ...potong, [-1.3, m.r + Math.sqrt((R + 0.03) ** 2 - (-1.3 - zr0) ** 2)], [-1.3, 1.07]], 0.05, c, { x: h + 0.05 }); r.papan([[-1.28, 1.08], [-1.28, 1.7], [-0.48, 1.7], [-0.48, 1.08]], 0.03, c, { x: h + 0.045, ubah: ramping }); r.papan([[-1.2, 1.12], [-1.2, 1.62], [-0.56, 1.62], [-0.56, 1.12]], 0.036, kaca, { x: h + 0.05, ubah: ramping });
    r.kotak(0.012, 0.13, 3.66, -h - 0.002, 0.88, -0.06, 0xf0c63a); r.kotak(0.012, 0.13, 1.1, h + 0.002, 0.88, 1.0, 0xf0c63a); r.kotak(0.012, 0.13, 0.84, h + 0.08, 0.88, -0.88, 0xf0c63a);
    r.kotak(0.62, 0.22, 0.12, 0, 2.04, 0.42, 0xf5f2e8); const biru = 0x23407c, z = 0.484;
    for (const [w, t, x, y] of [[0.02, 0.15, -0.16, 2.04], [0.02, 0.15, -0.06, 2.04], [0.12, 0.02, -0.11, 2.115], [0.12, 0.02, -0.11, 1.965], [0.12, 0.02, 0.11, 2.115], [0.02, 0.15, 0.16, 2.04]]) r.kotak(w, t, 0.01, x, y, z, biru);
  }
  return r.jadi();
}

/** Letak pinggul pengendara dan yang membonceng, dan tinggi kaki tokoh dari tanah supaya pinggulnya tepat di jok. */
const DUDUK = { depan: -0.15, belakang: -0.71, y: 0.13 };
/** Ukuran helm dari pusat kepala tokoh (lebar, tinggi, panjang). Cukup lebar untuk menutup telinga. */
const HELM = [0.264, 0.262, 0.24] as const;
/** Permukaan dari kisi (n + 1) x (m + 1) titik, dengan normal yang halus sampai ke sambungannya. */
function kisi(n: number, m: number, titik: (u: number, v: number) => V3, balik = false) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) pos.push(...titik(i / n, k / m));
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * (m + 1) + k, b = a + m + 1, q = [a, a + 1, b, b, a + 1, b + 1]; idx.push(...(balik ? q.reverse() : q)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const h = mergeVertices(g, 1e-4); h.computeVertexNormals(); return h;
}
/** Helm setengah muka: menutup ubun-ubun, telinga, dan tengkuk, terbuka di wajah; ada pet, list karet, dan tali dagu. `kepala` = pusat kepala. */
function helm(r: Rakit, kepala: THREE.Vector3, warna: number) {
  const [ax, ay, az] = HELM, P: V3 = [kepala.x, kepala.y, kepala.z], karet = 0x25262a, cangkang = new THREE.Color(warna), garis = new THREE.Color(warna).lerp(new THREE.Color(0xffffff), warna === 0xe9e2d0 ? 0 : 0.75);
  if (warna === 0xe9e2d0) garis.set(0x3f7a5f);
  // tepi bawah menurut arah (0 = depan): setinggi alis di depan, turun di samping mata, sampai rahang dan tengkuk
  const tepi = (a: number) => { const q = Math.abs(a); return 0.1 - 0.25 * THREE.MathUtils.smoothstep(q, 0.86, 1.3) - 0.015 * THREE.MathUtils.smoothstep(q, 1.6, 3.1); };
  const di = (a: number, t: number, k = 1): V3 => { const f = t * Math.acos(tepi(a) / ay), s = Math.sin(f), l = (f > Math.PI / 2 ? 1 - (1 - s) * 0.3 : s) * k; return [Math.sin(a) * ax * l, Math.cos(f) * ay * k, Math.cos(a) * az * l]; };
  const arah = (u: number) => Math.PI + u * Math.PI * 2, putar = (a: number) => (a > Math.PI ? a - Math.PI * 2 : a);
  // strip di tengah dari dahi ke belakang
  r.tambah(kisi(56, 14, (u, v) => di(putar(arah(u)), v)), (x, _y, _z, c) => { c.copy(Math.abs(x - P[0]) < 0.034 ? garis : cangkang); }, P);
  r.tambah(kisi(40, 8, (u, v) => di(putar(arah(u)), v, 0.955), true), karet, P);
  const lingkar = Array.from({ length: 72 }, (_, i) => new THREE.Vector3(...di(putar(arah(i / 72)), 1, 0.985)));
  r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lingkar, true), 110, 0.011, 6, true), karet, P);
  // pet pendek yang melengkung mengikuti dahi
  const pet = (u: number, v: number, y: number): V3 => { const a = (u - 0.5) * 1.9, q = di(a, 0.97), maju = 0.095 * Math.cos((u - 0.5) * Math.PI) ** 0.7 * v; return [q[0] + Math.sin(a) * maju * 0.6, q[1] + 0.012 + y - maju * 0.22, q[2] + maju]; };
  r.tambah(kisi(20, 4, (u, v) => pet(u, v, 0.008)), warna, P); r.tambah(kisi(20, 4, (u, v) => pet(u, v, -0.006), true), karet, P);
  r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => new THREE.Vector3(...pet(i / 20, 1, 0.001)))), 40, 0.008, 5), warna, P);
  for (const s of [-1, 1]) { const q = di(s * 1.0, 0.86); r.bola(0.016, P[0] + q[0], P[1] + q[1], P[2] + q[2], KROM); }
  // tali dagu
  const dagu = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((q) => new THREE.Vector3(q * 0.232, -0.13 - 0.085 * (1 - q * q), 0.05 + 0.075 * (1 - q * q)));
  r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dagu), 24, 0.009, 5), karet, P);
}
/** Motor bebek dengan sayap pelindung kaki, dan helm pengendaranya. */
function bentukMotor(warna: number, kepala: [THREE.Vector3, number][]) {
  const r = new Rakit(), c = cat(warna), R = 0.29, zf = 0.62, zr = -0.6, putih = 0xe9e6dc, besi = 0x8b9096;
  for (const z of [zf, zr]) ban(r, 0, R, z, R, 0.045);
  // garpu, lengan ayun, sokbreker, dan sepatbor
  for (const s of [-1, 1]) { r.ruas([s * 0.075, R, zf], [s * 0.07, 0.86, 0.4], 0.02, besi); r.ruas([s * 0.09, R, zr], [s * 0.09, 0.36, -0.08], 0.022, HITAM); r.ruas([s * 0.12, R + 0.02, zr], [s * 0.12, 0.68, -0.48], 0.026, 0xb9372f, 7); }
  for (const [z, a0, a1, w] of [[zf, 0.6, 1.75, c], [zr, 1.0, 1.7, HITAM]] as [number, number, number, Cat][]) r.tambah(new THREE.TorusGeometry(R + 0.03, 0.055, 6, 14, a1), w, [0, R, z], [0, -Math.PI / 2, a0], [1, 1, 1.4]);
  // rangka tengah, mesin, dan knalpot
  r.papan([[-0.1, 0.5], [-0.12, 0.66], [0.12, 0.62], [0.36, 0.86], [0.44, 0.82], [0.24, 0.44], [0.08, 0.42]], 0.13, c, { tumpul: 0.025 });
  r.papan([[-0.84, 0.72], [-0.86, 0.8], [-0.1, 0.72], [0, 0.56], [-0.14, 0.44], [-0.36, 0.5]], 0.22, c, { tumpul: 0.04 });
  r.kotak(0.2, 0.2, 0.3, 0, 0.34, 0.03, 0x6f747a); r.tambah(new THREE.CylinderGeometry(0.09, 0.09, 0.27, 14), 0x9aa0a6, [0, 0.33, -0.04], [0, 0, Math.PI / 2]); r.ruas([0, 0.36, 0.15], [0, 0.38, 0.33], 0.065, 0x7d8288, 8);
  r.ruas([-0.12, 0.27, 0.2], [-0.14, 0.24, -0.25], 0.022, KROM); r.ruas([-0.15, 0.26, -0.28], [-0.16, 0.34, -0.8], 0.045, KROM, 9); r.kotak(0.03, 0.09, 0.5, 0.11, 0.3, -0.34, HITAM);
  // sayap putih di kanan-kiri kaki, jok, dan setang
  for (const s of [-1, 1]) r.papan([[0.46, 0.84], [0.5, 0.6], [0.36, 0.34], [0.26, 0.36], [0.32, 0.62], [0.38, 0.84]], 0.03, putih, { x: s * 0.19 });
  r.papan([[0.4, 0.86], [0.49, 0.84], [0.53, 0.62], [0.44, 0.44], [0.38, 0.46], [0.44, 0.64]], 0.38, c, { tumpul: 0.02 });
  r.papan([[-0.8, 0.8], [-0.78, 0.86], [-0.4, 0.86], [-0.14, 0.81], [-0.04, 0.74], [-0.14, 0.71]], 0.25, 0x211f20, { tumpul: 0.04 });
  r.papan([[0.3, 0.92], [0.32, 1.06], [0.44, 1.05], [0.53, 0.94], [0.44, 0.86]], 0.24, c, { tumpul: 0.04 }); r.ruas([0, 0.8, 0.41], [0, 0.95, 0.38], 0.05, HITAM);
  for (const s of [-1, 1]) {
    r.ruas([s * 0.1, 1, 0.38], [s * 0.33, 1.02, 0.27], 0.017, besi); r.ruas([s * 0.24, 1.012, 0.31], [s * 0.35, 1.022, 0.26], 0.026, HITAM); r.ruas([s * 0.2, 1.02, 0.35], [s * 0.27, 1.2, 0.32], 0.008, HITAM, 4); r.bola(0.06, s * 0.28, 1.23, 0.32, HITAM, [1, 0.8, 0.3]);
    r.bola(0.035, s * 0.16, 0.92, 0.5, 0xe58a2a); r.bola(0.03, s * 0.13, 0.7, -0.88, 0xe58a2a); for (const [y, z] of [[0.385, 0.16], [0.43, -0.3]]) { r.ruas([s * 0.06, y - 0.05, z - 0.02], [s * 0.13, y - 0.01, z], 0.014, besi, 5); r.kotak(0.13, 0.025, 0.08, s * 0.18, y, z, HITAM); }
  }
  r.bola(0.085, 0, 0.97, 0.505, 0xf4f1dc, [1, 0.85, 0.5]); r.kotak(0.13, 0.07, 0.05, 0, 0.77, -0.87, 0xb3201d); r.papan([[-0.8, 0.88], [-0.94, 0.9], [-0.94, 0.92], [-0.8, 0.9]], 0.2, KROM); pelat(r, 0.6, -0.9, 0.24); pelat(r, 0.72, 0.55, 0.2);
  for (const [k, w] of kepala) helm(r, k, w);
  return r.jadi();
}

/** Lampu depan, lampu belakang, dan sorotnya di aspal. Hanya terlihat saat malam (nightMat). */
function sorot(kiri: number, y: number, z: number, ekor: number) {
  const r = new Rakit(), jauh = z + 7.5, lampu: Cat = 0xffe2a0;
  for (const s of kiri ? [-1, 1] : [0]) {
    r.bola(0.11, s * kiri, y, z + 0.05, lampu, [1, 1, 0.4]); r.bola(kiri ? 0.09 : 0.06, s * (kiri + 0.05), y + 0.06, ekor - 0.04, 0xd01a10, [1, 1, 0.3]);
    const g = new THREE.CircleGeometry(1, 24, 0, 6.2832).rotateX(-Math.PI / 2), hangat = new THREE.Color(0xffd48a);
    // titik tengah terang, tepinya hitam (tidak menambah cahaya)
    r.tambah(g, (x, _y, w, c) => { const t = Math.hypot((x - s * kiri) / 1.3, (w - (z + jauh) / 2) / 3.7); c.copy(hangat).multiplyScalar(0.34 * Math.max(0, 1 - t)); }, [s * kiri, 0.02, (z + jauh) / 2], [0, 0, 0], [1.3, 1, 3.7]);
  }
  return r.jadi();
}
/** Roda mobil lengkap (ban beralur dan pelek kaleng), atau pelek motor berjari-jari. Berputar pada sumbu x. */
function pelek(motor: boolean) {
  const r = new Rakit();
  if (motor) {
    r.tambah(new THREE.TorusGeometry(0.205, 0.014, 6, 24), KROM, undefined, [0, Math.PI / 2, 0]); r.tambah(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 10), 0x8b9096, undefined, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 9; i++) r.kotak(0.008, 0.41, 0.008, i % 2 ? 0.015 : -0.015, 0, 0, 0xb9bfc5, [(i * Math.PI) / 9, 0, 0]);
  } else {
    // penampang ban [jari-jari, x]: bibir pelek, dinding samping, bahu, dan tapak dengan tiga alur keliling
    const alur = (x: number): Sisi => [[RODA, x - 0.011], [RODA - 0.014, x - 0.007], [RODA - 0.014, x + 0.007], [RODA, x + 0.011]];
    const ban: Sisi = [[0.166, -0.07], [0.19, -0.088], [0.25, -0.092], [0.288, -0.08], ...alur(-0.04), ...alur(0), ...alur(0.04), [0.288, 0.08], [0.25, 0.092], [0.19, 0.088], [0.166, 0.07]];
    const putar = (sisi: Sisi, seg: number) => new THREE.LatheGeometry(sisi.map(([a, x]) => new THREE.Vector2(a, x)), seg);
    r.tambah(putar(ban, 28), (x, y, z, c) => { const a = Math.hypot(y, z); c.set(Math.abs(x) < 0.06 && a < RODA - 0.006 ? 0x101114 : a > 0.28 ? 0x36383d : 0x2a2c30); }, undefined, [0, 0, -Math.PI / 2]);
    for (const s of [-1, 1]) {
      // kembang ban di kedua bahu
      for (let i = 0; i < 22; i++) { const a = ((i + (s > 0 ? 0.5 : 0)) / 22) * Math.PI * 2; r.kotak(0.026, 0.016, 0.05, s * 0.07, Math.cos(a) * 0.293, Math.sin(a) * 0.293, 0x3d3f45, [a, 0, 0]); }
      r.tambah(putar([[0.172, 0.07], [0.172, 0.088], [0.16, 0.086], [0.15, 0.052], [0.11, 0.038], [0.06, 0.05], [0.05, 0.064], [0, 0.068]], 24), 0xb4bac0, undefined, [0, 0, (-s * Math.PI) / 2]);
      r.bola(0.036, s * 0.066, 0, 0, 0x55595e, [0.45, 1, 1]);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; r.tambah(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 8), 0x1a1b1e, [s * 0.043, Math.cos(a) * 0.123, Math.sin(a) * 0.123], [0, 0, Math.PI / 2]); }
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; r.tambah(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 6), 0x6b7076, [s * 0.056, Math.cos(a) * 0.075, Math.sin(a) * 0.075], [0, 0, Math.PI / 2]); }
    }
  }
  return r.jadi();
}

const catKendaraan = soft({ vertexColors: true });
/** Satu kendaraan = satu mesh badan, ditambah lampu yang hanya digambar saat malam. `roda` = letak pelek [x, jari-jari, z]. */
export function makeVehicle(kind: Kind, warna: number, ke = 0) {
  const g = new THREE.Group(), roda: V3[] = [], orang: Villager[] = []; let badan: THREE.BufferGeometry, lampu: THREE.BufferGeometry;
  if (kind === 'motor') {
const p = PENGENDARA[ke % PENGENDARA.length], kepala: [THREE.Vector3, number][] = [];
    for (const [q, z] of [[p, DUDUK.depan], [p.bonceng, DUDUK.belakang]] as const) {
      if (!q) continue;
      const v = new Villager(q.look), belakang = z === DUDUK.belakang; v.duduk(belakang); v.root.position.set(0, DUDUK.y + (belakang ? 0.07 : 0), z); g.add(v.root); g.updateMatrixWorld(true); orang.push(v); kepala.push([v.pusatKepala(new THREE.Vector3()), q.helm]);
    }
    badan = bentukMotor(warna, kepala); lampu = sorot(0, 0.97, 0.52, -0.9); for (const z of [0.62, -0.6]) roda.push([0, 0.29, z]);
  } else {
    const m = { angkot: ANGKOT, keluarga: KELUARGA, sedan: SEDAN }[kind];
    badan = bentukMobil(m, warna, kind === 'angkot'); lampu = sorot(m.lampu[0], m.lampu[1], m.lampu[2], m.ekor[2]); for (const z of m.roda) for (const s of [-1, 1]) roda.push([s * (m.w / 2 - 0.11), m.r, z]);
  }
  const b = new THREE.Mesh(badan, catKendaraan); b.castShadow = b.receiveShadow = true; g.add(b, new THREE.Mesh(lampu, nightMat));
  return { g, roda, orang };
}

// Lintasan kendaraan: lengkung jalan desa, lalu lurus lewat jembatan sampai ujung kota.
const LINTASAN: Jalur = (() => {
  const x = [...DESA.x], z = [...DESA.z], s = [...DESA.s], ax = [...DESA.ax], az = [...DESA.az];
  for (let q = Math.ceil(x[x.length - 1]) + 1; q <= 345; q++) { s.push(s[s.length - 1] + q - x[x.length - 1]); x.push(q); z.push(0); ax.push(1); az.push(0); }
  return { nama: 'lintasan', lebar: DESA.lebar, jenis: 'aspal', x, z, s, ax, az, panjang: s[s.length - 1] };
})();
const LAJUR = 1.4;
/** Tinggi permukaan jalan: aspal desa, dek jembatan (x 60,5 sampai 83,5), lalu aspal kota. Peralihannya landai. */
const tinggiJalan = (x: number) => { const m = THREE.MathUtils.smoothstep; return 0.075 + 0.005 * m(x, 59.5, 60.5) - 0.03 * m(x, 83.5, 84.5); };

export class Traffic {
  private cars: { g: THREE.Group; roda: V3[]; orang: Villager[]; motor: boolean; ke: number; dir: number; u: number; v: number; max: number; len: number; mesin: Loop; nada: number }[] = [];
  private pelek: Record<'mobil' | 'motor', Kawanan>; private o = new THREE.Object3D(); private r = new THREE.Object3D();
  constructor(scene: THREE.Scene) {
    this.r.matrixAutoUpdate = this.o.matrixAutoUpdate = false;
    const jumlah = { mobil: 0, motor: 0 }, list: [Kind, number, number, number][] = [['angkot', 0x2f9e6b, -60, 1], ['motor', 0xd8322c, -10, 1], ['keluarga', 0xe4e2da, 90, 1], ['angkot', 0x3f7fd0, 210, 1], ['motor', 0x2d5fb5, 290, 1], ['motor', 0x333333, 20, -1], ['angkot', 0x2f9e6b, 130, -1], ['sedan', 0xa52f2a, 230, -1], ['motor', 0xe88b2c, 300, -1]];
    for (const [k, c, x, dir] of list) {
      const motor = k === 'motor', { g, roda, orang } = makeVehicle(k, c, jumlah.motor / 2), jenis = motor ? 'motor' : 'mobil', ke = jumlah[jenis]; scene.add(g); jumlah[jenis] += roda.length;
      const max = motor ? 9 : k === 'angkot' ? 7 : 8;
      this.cars.push({ g, roda, orang, motor, ke, dir, u: dekatDi(LINTASAN, x, 0).s, v: max, max, len: k === 'motor' ? 1.2 : 2.3, mesin: new Loop(motor ? 'motor' : k === 'angkot' ? 'angkot' : 'mobil', { ref: motor ? 5 : 6 }), nada: 0.95 + (this.cars.length % 4) * 0.035 });
    }
    // semua pelek digambar dalam dua perintah, satu untuk mobil dan satu untuk motor
    this.pelek = { mobil: new Kawanan(scene, pelek(false), catKendaraan, jumlah.mobil), motor: new Kawanan(scene, pelek(true), catKendaraan, jumlah.motor) }; this.pelek.mobil.mesh.castShadow = true;
    this.update(0, { x: 0, z: 1e3 });
  }
  /** Matikan suara mesin selama pemain di dalam ruangan, karena lalu lintasnya berhenti. */
  senyap() { for (const c of this.cars) c.mesin.henti(); }
  /** Mengembalikan kendaraan yang harus mengerem karena pemain (untuk klakson), atau null. */
  update(dt: number, p: { x: number; z: number }) {
    let honk: { pos: THREE.Vector3; motor: boolean } | null = null;
    // posisi pemain dilihat dari jalan: jarak sepanjang lintasan dan seberapa jauh ke kanannya
    const pp = dekatDi(LINTASAN, p.x, p.z), pt = titikPada(LINTASAN, pp.s), sisi = (p.x - pp.x) * -pt.az + (p.z - pp.z) * pt.ax, dekat = pp.jarak < 8;
    for (const c of this.cars) {
      const lajur = -c.dir * LAJUR, ahead = (pp.s - c.u) * c.dir;
      let blocked = dekat && Math.abs(sisi - lajur) < 1.7 && ahead > -1 && ahead < 9;
      if (blocked && c.v > 4) honk = { pos: c.g.position, motor: c.motor };
      for (const o of this.cars) if (o !== c && o.dir === c.dir) { const a = (o.u - c.u) * c.dir; if (a > 0 && a < c.len + o.len + 3) blocked = true; }
      c.v += ((blocked ? 0 : c.max) - c.v) * Math.min(1, dt * (blocked ? 6 : 1.2));
      c.u += c.v * c.dir * dt;
      if (c.u > LINTASAN.panjang) c.u = 0; if (c.u < 0) c.u = LINTASAN.panjang;
      const t = titikPada(LINTASAN, c.u), nx = -t.az, nz = t.ax;
      c.g.position.set(t.x + nx * lajur, tinggiJalan(t.x), t.z + nz * lajur); c.g.visible = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) < 170 || p.z > 900; c.g.rotation.y = Math.atan2(t.ax * c.dir, t.az * c.dir);
      if (c.g.visible) for (const v of c.orang) { v.detail(Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z)); v.kedip(dt); }
      // mesin terdengar di bawah 70 m; di luar itu sumbernya dilepas
      const jauh = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z), gas = c.v / c.max;
      c.mesin.atur((c.motor ? 0.9 : 0.8) * (0.55 + 0.45 * gas) * Math.max(0, Math.min(1, (72 - jauh) / 15)), (0.75 + 0.5 * gas) * c.nada, c.g.position);
      c.g.updateMatrix(); const k = this.pelek[c.motor ? 'motor' : 'mobil'];
      c.roda.forEach(([x, jari, z], i) => { if (!c.g.visible) return k.taruh(c.ke + i, null); this.o.position.set(x, jari, z); this.o.scale.setScalar(c.motor ? 1 : jari / RODA); this.o.rotation.x = (c.u * c.dir) / jari; this.o.updateMatrix(); k.taruh(c.ke + i, this.r.matrix.multiplyMatrices(c.g.matrix, this.o.matrix)); });
      // pemain tidak bisa menembus badan kendaraan: didorong ke samping
      const dx = pp.s - c.u, dz = sisi - lajur, hw = c.len + 0.3, hd = c.len > 2 ? 1.2 : 0.6;
      if (dekat && Math.abs(dx) < hw && Math.abs(dz) < hd) { const geser = lajur + (Math.sign(dz) || 1) * hd - sisi; p.x += pt.az * -geser; p.z += pt.ax * geser; }
    }
    return honk;
  }
}
