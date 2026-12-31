import * as THREE from 'three';
import { GELAP, HITAM, KROM, kisi, tua, type Bodi, type Jenis, type Mobil, type Muka, type V3 } from './bentukKendaraan';

// Isi kabin mobil: lantai, dinding dalam, dasbor, jok, dan setir. Semuanya menyatu dengan geometri mobilnya, jadi tidak menambah perintah gambar.

/** Tempat duduk sopir dan setirnya, di koordinat mobil. Setir di kanan (-x). */
export interface Kokpit { /** Ukuran sopirnya supaya kepalanya tidak menyentuh atap. */ ukuran: number; /** Titik tengah sendi paha. */ pinggul: V3; condong: number; setir: V3; /** Rebahnya lingkar setir: 0 = tegak, 1,57 = rata seperti meja. */ rebah: number; R: number; lantai: number; jok: number }
export const KOKPIT: Record<Exclude<Jenis, 'motor'>, Kokpit> = {
  angkot: { ukuran: 0.94, pinggul: [-0.36, 0.84, 0.7], condong: 0.05, setir: [-0.36, 1.13, 1.1], rebah: 0.75, R: 0.175, lantai: 0.5, jok: 0x9c3f38 },
  keluarga: { ukuran: 0.92, pinggul: [-0.38, 0.79, 0.04], condong: 0, setir: [-0.38, 1.08, 0.44], rebah: 0.45, R: 0.165, lantai: 0.53, jok: 0x66727c },
  sedan: { ukuran: 0.8, pinggul: [-0.36, 0.54, -0.2], condong: -0.2, setir: [-0.36, 0.89, 0.16], rebah: 0.42, R: 0.155, lantai: 0.5, jok: 0xa98d66 },
};
/** Sumbu setir, menghadap ke sopirnya. */
export const sumbuSetir = (k: Kokpit): V3 => [0, Math.sin(k.rebah), -Math.cos(k.rebah)];
export const SETIR = 6;

interface Alat { bengkok: (x: number, y: number, z: number) => V3; bengkokKabin: (x: number, y: number, z: number) => V3; /** Ujung belakang dan depan ruangnya. */ ruang: [number, number]; kabin: [number, number]; /** Tinggi tepi badan bawah di z. */ kap: (z: number) => number; /** Pintu geser yang terbuka di kiri. */ pintu: [number, number] | null }
export function isiMobil(r: Bodi, jenis: Exclude<Jenis, 'motor'>, m: Mobil, a: Alat) {
  const K = KOKPIT[jenis], { jok, lantai } = K, [r0, r1] = a.ruang, angkot = jenis === 'angkot', W = m.w - 0.1, f = (x: number, y: number, z: number): V3 => (y > m.sabuk ? a.bengkokKabin(x, y, z) : a.bengkok(x, y, z)), panelnya = angkot ? 0x6a6660 : 0x4d4a46, dasbor = angkot ? 0x3b3d42 : jenis === 'sedan' ? 0x4a3c30 : 0x3a4148;
  // lantai dan dinding dalam, dari lantai sampai bibir jendela
  const zs = [r0, ...[-1.3, -0.8, -0.46, 0.42, 0.9, 1.25].filter((z) => z > r0 + 0.05 && z < r1 - 0.05), r1], n = zs.length - 1, lubangPintu = (i: number) => !!a.pintu && zs[i] > a.pintu[0] - 0.01 && zs[i + 1] < a.pintu[1] + 0.01;
  for (const s of [1, -1]) r.tambah(kisi(n, 2, (i, k) => f(s * W, THREE.MathUtils.lerp(lantai, a.kap(zs[i]) - 0.015, k / 2), zs[i]), [-s, 0, 0], (i) => s > 0 && lubangPintu(i)), panelnya);
  r.tambah(kisi(n, 1, (i, k) => f(k ? W : -W, lantai, zs[i]), [0, 1, 0]), tua(panelnya, 0.75)); if (a.pintu) r.tambah(kisi(1, 1, (i, k) => f(W - 0.02 + k * 0.1, lantai - 0.002, a.pintu![i]), [0, 1, 0]), tua(panelnya, 0.75));
  for (const [z, s] of [[r0, 1], [r1, -1]]) r.tambah(kisi(1, 1, (i, k) => f(i ? W : -W, k ? a.kap(z) + 0.02 : lantai, z), [0, 0, s]), tua(panelnya, 0.6));

  // dasbor: dari kaki kaca depan melandai ke sopir lalu turun ke lutut
  const z = a.kabin[1] - 0.075, kap = Math.max(a.kap(z), a.kap(z - 0.3)), garis: [number, number][] = [[z, kap - 0.02], [z - 0.04, kap + 0.03], [z - 0.11, kap + 0.055], [z - 0.27, kap + 0.06], [z - 0.325, kap + 0.04], [z - 0.335, kap - 0.02], [z - 0.31, kap - 0.2], [z - 0.24, lantai + 0.1]], ND = garis.length - 1;
  r.tambah(kisi(4, ND, (i, k) => { const [q, y] = garis[k]; return (k < 4 ? a.bengkokKabin : f)((i / 2 - 1) * (k < 2 ? W - 0.05 : W + 0.01), y, q); }, [0, 0.6, -1]), dasbor);
  { // panel jarum di balik setir, radio, dan laci
    const x = K.setir[0], zd = z - 0.336, muka: Muka = (p, q, h) => [p, kap - 0.06 + q, zd - h]; r.lonjong([[z - 0.3, kap + 0.06, 0.15, 0.045], [z - 0.16, kap + 0.055, 0.14, 0.03]], tua(dasbor, 0.8), { x, n: 3, ruas: 2, seg: 10 });
    for (const s of [-1, 1]) { r.bantal((p, q, h) => [x + s * 0.062 + p, kap + 0.062 + q, z - 0.336 - h], 0.045, 0.028, 0.004, 0xe9e4d2, [0, 0, -1], { n: 2.4, seg: 12 }); r.ruas([x + s * 0.062, kap + 0.052, z - 0.344], [x + s * 0.062 + 0.02, kap + 0.078, z - 0.344], 0.003, 0xd8402f, 4); }
    r.bantal((p, q, h) => muka(p, q, h), 0.1, 0.032, 0.008, HITAM, [0, 0, -1], { n: 6, seg: 12 }); r.bantal((p, q, h) => muka(p, q, h + 0.006), 0.05, 0.012, 0.004, 0x8fc7a0, [0, 0, -1], { n: 6, seg: 8 }); r.bantal((p, q, h) => muka(0.36 + p, q - 0.03, h), 0.16, 0.06, 0.008, tua(dasbor, 1.25), [0, 0, -1], { n: 7, seg: 12 });
  }
  // setir: lingkar, tiga jari, dan tengahnya. Berputar sendiri (bagian 6)
  {
    const [x, y, zz] = K.setir, c = Math.cos(K.rebah), s = Math.sin(K.rebah), di = (u: number, v: number, h = 0): V3 => [x + u, y + v * c + h * s, zz + v * s - h * c], lama = r.bagian;
    r.bagian = SETIR; r.tambah(new THREE.TorusGeometry(K.R, 0.0135, 7, 24), HITAM, [x, y, zz], [K.rebah, 0, 0]);
    for (const q of [0.12, Math.PI - 0.12, -Math.PI / 2]) r.ruas(di(0, 0, -0.012), di(Math.cos(q) * (K.R - 0.006), Math.sin(q) * (K.R - 0.006)), 0.011, 0x4a4d53, 6); r.bantal((p, q, h) => di(p, q, h - 0.012), 0.05, 0.042, 0.02, 0x3a3c42, sumbuSetir(K), { n: 3, seg: 12, alas: 0.03 }); r.bantal((p, q, h) => di(p, q, h + 0.008), 0.018, 0.014, 0.004, KROM, sumbuSetir(K), { n: 2, seg: 8 });
    r.bagian = lama; r.ruas(di(0, 0, -0.02), [x, kap - 0.05, z - 0.3], 0.026, GELAP, 7);
  }
  // jok depan: alas, sandaran, dan bantal kepala
  const [px, py, pz] = K.pinggul, u = K.ukuran, atas = py - 0.095 * u;
  const kursi = (x: number, y: number, q: number, w: number, kepala: boolean, tinggi = 0.5) => {
    r.lonjong([[q - 0.2, y - 0.065, w, 0.06], [q + 0.04, y - 0.065, w, 0.065], [q + 0.24, y - 0.045, w * 0.96, 0.06]], jok, { x, n: 4, ruas: 3, seg: 10 }); r.kotak(w * 1.7, Math.max(0.02, y - 0.12 - lantai), 0.36, x, (y - 0.12 + lantai) / 2, q, GELAP);
    const s = 0.22 - K.condong * 0.6, naik = (t: number): [number, number] => [q - 0.215 - s * t, y + 0.02 + t]; r.lonjong([[...naik(0), w, 0.05], [...naik(tinggi * 0.5), w * 0.98, 0.055], [...naik(tinggi), w * 0.8, 0.045]], tua(jok, 0.88), { x, n: 4, ruas: 3, seg: 10 });
    if (kepala) r.lonjong([[...naik(tinggi + 0.08), 0.1, 0.035], [...naik(tinggi + 0.19), 0.095, 0.035]], tua(jok, 0.8), { x, n: 4, ruas: 1, seg: 8 });
  };
  kursi(px, atas, pz, 0.21, !angkot); kursi(-px, atas, pz, 0.21, !angkot);
  if (angkot) {
    // sekat di belakang jok depan, dua bangku panjang yang berhadapan, sandarannya, dan pegangan di langit-langit
    const ya = 0.8, b0 = r0 + 0.02, b1 = 0.3, k1 = -0.52; for (const [s, ujung] of [[-1, b1], [1, k1]]) {
      const x = s * (W - 0.185); r.lonjong([[b0 + 0.03, ya, 0.17, 0.055], [ujung - 0.03, ya, 0.17, 0.055]], jok, { x, n: 4, ruas: 3, seg: 10 }); r.kotak(0.26, ya - 0.05 - lantai, ujung - b0 - 0.08, s * (W - 0.15), (ya - 0.05 + lantai) / 2, (ujung + b0) / 2, 0x33353a);
      r.lembar((q, y, h) => f(s * (W - 0.012 - h), y, q), b0 + 0.05, ujung - 0.05, ya + 0.04, m.sabuk + 0.015, 0.045, tua(jok, 0.85), [-s, 0, 0], 4, 1, true); const y = m.atap - 0.17; r.pipa([[s * 0.24, y + 0.06, b0 + 0.2], [s * 0.24, y, b0 + 0.28], [s * 0.24, y, ujung - 0.2], [s * 0.24, y + 0.06, ujung - 0.12]], 0.011, KROM, 8, 6);
    }
    r.lembar((x, y, h) => f(x, y, pz - 0.36 - h), -W + 0.02, W - 0.02, lantai, 1.02, 0.02, 0x55585d, [0, 0, -1], 2, 1, true);
  } else {
    // bangku belakang selebar mobil, dan papan di bawah kaca belakang
    const y = atas + (jenis === 'sedan' ? 0.03 : 0.02), q = jenis === 'sedan' ? -1.0 : -0.92, w = W - 0.09; kursi(0, y, q, w, false, jenis === 'sedan' ? 0.42 : 0.46);
  }
  { const y = Math.max(a.kap(r0), a.kap(a.kabin[0])) + 0.03, z1 = jenis === 'sedan' ? -1.22 : r0 + 0.02; r.lembar((x, q, h) => f(x, y + h, q), -W, W, a.kabin[0] + 0.13, z1, 0, tua(panelnya, 1.1), [0, 1, 0], 4, 2); r.lembar((x, q, h) => f(x, q, z1 + h), -W, W, m.sabuk - 0.14, y, 0, tua(panelnya, 0.9), [0, 0, 1], 4, 1); }
  // kaca spion tengah
  { const p = a.bengkokKabin(0, m.atap - 0.19, a.kabin[1] - 0.08); r.ruas([0, p[1] + 0.05, p[2] - 0.02], p, 0.008, HITAM, 5); r.bola(1, 0, p[1] - 0.01, p[2] - 0.025, HITAM, [0.105, 0.03, 0.016], [0.1, 0, 0], 12); r.bantal((x, y, h) => [x, p[1] - 0.01 + y, p[2] - 0.037 - h], 0.09, 0.022, 0.004, 0xa9c3ca, [0, 0, -1], { n: 3.4, seg: 12 }); }
}
