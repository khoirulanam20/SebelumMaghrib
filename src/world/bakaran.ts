import * as THREE from 'three';
import type { Builder } from './builder';

/** Tempat daun dan sampah kebun dibakar (butir 8 di docs/PLAN-IMERSI.md): tanah kosong, paling dekat 8 m dari dinding rumah supaya asapnya tidak menempel di tembok. Tumpukannya selalu ada; api dan asapnya di render/udara.ts, hanya sore. */
export const BAKAR: readonly (readonly [number, number])[] = [[-34, -56], [27.5, -56]];
/** Jari-jari tanah hangusnya: rumput tidak tumbuh di sini. */
export const HANGUS = 1.02;
const R = 0.52, T = 0.3;
const rng = (b: number) => () => { b = (b * 16807) % 2147483647; return b / 2147483647; };
/** Jari-jari tumpukan ke arah `a`: tepinya tidak bulat rata. */
const tepi = (a: number, f: number) => R * (1 + 0.13 * Math.sin(a * 3 + f) + 0.08 * Math.sin(a * 5 + f * 2));
/** Tinggi permukaan tumpukan di (x, z) dari pusatnya: gundukan yang tidak rata, puncaknya agak bergeser. */
function tinggi(x: number, z: number, f: number) {
  const a = Math.atan2(z, x), u = Math.min(1, Math.hypot(x - 0.03, z + 0.02) / tepi(a, f));
  return T * (1 - u * u) ** 0.85 + 0.022 * Math.sin(x * 21 + f) * Math.sin(z * 19 + f * 3) * (1 - u);
}
/** Puncak tumpukan: asapnya keluar dari sini. */
export const PUNCAK = T;
/** Celah di sela daun yang membara: letak dari pusat (x, tinggi, z) dan ukurannya. */
export const BARA: readonly (readonly [number, number, number, number])[] = ([[0.1, 0.1, 0.05], [-0.13, 0.06, 0.042], [0.02, -0.15, 0.046], [0.24, -0.06, 0.036], [-0.2, -0.12, 0.034], [-0.03, 0.25, 0.038], [0.27, 0.17, 0.034], [-0.3, 0.1, 0.036], [-0.12, -0.31, 0.034], [0.19, -0.27, 0.036]] as const).map(([x, z, r]) => [x, tinggi(x, z, 1) + 0.05, z, r]);

/** Lempeng abu di kaki tumpukan: tepinya tidak rata dan masuk ke tanah, jadi tidak ada garis bulat yang mengambang. */
function lempeng(r: number, y: number, f: number, n = 44) {
  const p: number[] = [], t = (i: number, k: number) => { const a = (i / n) * Math.PI * 2, q = r * k * (1 + 0.07 * Math.sin(a * 2 + f) + 0.05 * Math.sin(a * 3 + f * 2) + 0.025 * Math.sin(a * 5 + f)); return [Math.cos(a) * q, k < 1 ? y : -0.008, Math.sin(a) * q]; };
  for (let i = 0; i < n; i++) { const a = t(i, 0.82), b = t(i + 1, 0.82), c = t(i, 1), d = t(i + 1, 1); p.push(0, y, 0, ...b, ...a, ...a, ...b, ...c, ...b, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function gundukan(f: number) {
  const p: number[] = [], N = 20, L = 5;
  const t = (i: number, k: number) => { const a = (i / N) * Math.PI * 2, q = (k / L) * tepi(a, f), x = Math.cos(a) * q, z = Math.sin(a) * q; return [x, k === L ? 0.004 : tinggi(x, z, f), z]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < L; k++) { const a = t(i, k), b = t(i + 1, k), c = t(i, k + 1), d = t(i + 1, k + 1); if (k) p.push(...a, ...b, ...c); p.push(...b, ...d, ...c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); return o;
}
/** Daun kering: lonjong berujung runcing, terlipat di tulang tengahnya dan melengkung. Dua sisi. */
function daun(pj: number, lb: number, lipat: number, lengkung: number) {
  const tulang = [0, 0.33, 0.7, 1].map((u) => [0, lengkung * Math.sin(u * Math.PI) * pj, (u - 0.5) * pj]), sisi = (s: number) => [0.33, 0.7].map((u, i) => [s * lb * (i ? 0.42 : 0.5), lengkung * Math.sin(u * Math.PI) * pj + lipat * lb, (u - 0.5) * pj]), p: number[] = [];
  for (const s of [1, -1]) { const [a, b] = sisi(s), t = tulang, muka = [[t[0], a, t[1]], [t[1], a, b], [t[1], b, t[2]], [t[2], b, t[3]]]; for (const [x, y, z] of muka) p.push(...x, ...y, ...z, ...x, ...z, ...y); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

/** Tumpukan daun kering dan ranting di atas tanah hangus. Digabung ke benda diam lain, jadi tidak menambah gambar sendiri. */
export function bakaran(b: Builder) {
  const DAUN = [0x9a6430, 0xb5803f, 0x7c4c26, 0xc79a55, 0x66401f, 0xa8703a, 0x8b7a3c], GOSONG = [0x3a2d22, 0x2c241d, 0x4a3726], RANTING = [0x5b4330, 0x6d5138, 0x43342a];
  BAKAR.forEach(([cx, cz], ke) => b.at(cx, 0, cz, 0, () => {
    const r = rng(97 + ke * 31), f = 1;
    b.add(lempeng(0.58, 0.016, 4 + ke), 0x2f2720); // sekelilingnya menghitam lembut lewat noda di render/udara.ts
    b.add(gundukan(f), 0x4d3320);
    for (let i = 0; i < 200; i++) {
      // tiga perempatnya menutupi gundukan, sisanya tercecer di tanah hangus. Yang di kaki tumpukan sudah gosong
      const tumpuk = i < 156, a = tumpuk ? i * 2.39996 + r() * 0.3 : r() * 6.283, d = tumpuk ? Math.sqrt((i + 0.5) / 156) * tepi(a, f) * 1.02 : R + r() * 0.52, x = Math.cos(a) * d, z = Math.sin(a) * d, e = 0.03, h = tumpuk ? tinggi(x, z, f) : 0.022, nx = tumpuk ? (tinggi(x - e, z, f) - tinggi(x + e, z, f)) / (2 * e) : 0, nz = tumpuk ? (tinggi(x, z - e, f) - tinggi(x, z + e, f)) / (2 * e) : 0;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx + (r() - 0.5) * 0.7, 1, nz + (r() - 0.5) * 0.7).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.283)), o = new THREE.Euler().setFromQuaternion(q), pj = (tumpuk ? 0.14 : 0.1) + r() * 0.08, hitam = r() < (tumpuk ? 0.12 + 0.45 * (d / R) ** 2 : 0.3);
      b.add(daun(pj, pj * (0.42 + r() * 0.2), 0.12 + r() * 0.25, 0.06 + r() * 0.14), hitam ? GOSONG[Math.floor(r() * 3)] : DAUN[Math.floor(r() * 7)], x, h + 0.018 + r() * 0.02, z, [o.x, o.y, o.z]);
    }
    b.pakai('kayu', () => {
      for (let i = 0; i < 13; i++) { const a = r() * 3.1416, d = (r() - 0.5) * 0.5, pj = 0.45 + r() * 0.5, t = 0.009 + r() * 0.008, x = -Math.sin(a) * d, z = Math.cos(a) * d, h = tinggi(x, z, f) + 0.03; b.add(new THREE.CylinderGeometry(t * 0.55, t, pj, 5).rotateZ(Math.PI / 2), RANTING[i % 3], x, h, z, [0, -a, (r() - 0.5) * 0.5]); }
    }, true);
    b.collide(0.8, 0.8, 0, 0, 0.35);
  }));
}
