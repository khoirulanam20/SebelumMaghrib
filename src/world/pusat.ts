import { catatBidang } from '../render/sorotLampu';
import * as THREE from 'three';
import { AYUN, AYUNAN, LUNCUR, PEROSOTAN, lintasan, tanggaZ, tempatDuduk } from './benda';
import { kainBendera } from './bendera';
import { Builder, rng } from './builder';
import type { Kulit } from '../render/kulitBenda';
import { TEBAL_KARUNG, karung } from './karung';
import * as L from './layout';
import { bamboo, beringin, kamboja, tree } from './tumbuhan';

/**
 * Pusat desa dan tempat cerita (tahap F): balai desa, SD, TK, puskesmas, KUD, warnet, rumah Mbah Kakung, beringin, makam, kebun bambu.
 * Dinding, lantai, dan atapnya memakai bahan bertekstur yang sama dengan rumah warga supaya tidak terlihat asing.
 */
type V3 = [number, number, number];
const PUTIH: V3 = [1, 1, 1], KACA = 0xbfe2ee, GELAP = 0x4a3324;
const W = (h: number): V3 => new THREE.Color(h).toArray() as V3;

/** Satu bangunan: semua ukuran dalam koordinat bangunan (x ke kanan, z ke depan). */
export class Gedung {
  private M: THREE.Matrix4;
  constructor(readonly b: Builder, readonly t: L.Tapak) { this.M = new THREE.Matrix4().makeRotationY(t.rot).setPosition(t.x, 0, t.z); }
  private kirim(g: THREE.BufferGeometry, bahan: string, cat: V3) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set(cat, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.applyMatrix4(this.M);
    this.b.shape(g, bahan, this.t.x, this.t.z);
  }
  /** Balok bertekstur, y = sisi bawah. Teksturnya diulang tiap `skala` meter. */
  kotak(bahan: string, w: number, h: number, d: number, x: number, y: number, z: number, cat: V3 = PUTIH, skala = 2) {
    const yb = y;
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i) / skala, p.getZ(i) / skala);
      else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, p.getZ(i) / skala, (p.getY(i) - yb) / skala);
      else uv.setXY(i, p.getX(i) / skala, (p.getY(i) - yb) / skala);
    }
    this.kirim(g, bahan, cat);
  }
  /** Atap limas bergenteng. `ridge` = panjang bubungan. Di bawahnya ada plafon polos yang juga membuat bayangan. */
  atap(w: number, d: number, h: number, ridge: number, y: number, z = 0, warna = 0xc8603a, skala = 1.6) {
    const cat = W(warna);
    const a = w / 2, e = d / 2, r = ridge / 2, sd = Math.hypot(h, e), ss = Math.hypot(h, a - r), pos: number[] = [], uv: number[] = [];
    const f = (pts: number[][], uvs: number[][]) => { for (const i of pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { pos.push(pts[i][0], pts[i][1] + y, pts[i][2] + z); uv.push(uvs[i][0] / skala, uvs[i][1] / skala); } };
    f([[-a, 0, e], [a, 0, e], [r, h, 0], [-r, h, 0]], [[-a, 0], [a, 0], [r, sd], [-r, sd]]);
    f([[a, 0, -e], [-a, 0, -e], [-r, h, 0], [r, h, 0]], [[-a, 0], [a, 0], [r, sd], [-r, sd]]);
    f([[a, 0, e], [a, 0, -e], [r, h, 0]], [[-e, 0], [e, 0], [0, ss]]);
    f([[-a, 0, -e], [-a, 0, e], [-r, h, 0]], [[-e, 0], [e, 0], [0, ss]]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    this.kirim(g, 'genteng', cat);
    this.di(() => { this.b.roof(w - 0.08, d - 0.08, h * 0.98, ridge, 0, y - 0.07, z, GELAP); this.b.box(Math.max(0.3, ridge + 0.3), 0.14, 0.3, 0, y + h - 0.05, z, 0xb5502f); });
  }
  di(fn: () => void) { this.b.at(this.t.x, 0, this.t.z, this.t.rot, fn); }
}

interface Gaya {
  dinding: string; cat?: V3; /** Kulit tiang, lis, dan kusennya. Tanpa ini = cat kapur seperti temboknya. */ kulit?: Kulit; lis: number; atap?: number; pintu: number; papan: string; bg: string; fg: string;
  /** Dalam teras depan. */
  teras?: number; tinggi?: number; pintuDi?: number[]; jendelaDi?: number[]; /** Jendela kayu seperti di rumah warga, menyala saat malam. */ jendelaKayu?: boolean; atapTinggi?: number;
}
/** Bangunan desa umum: lantai ubin, badan bertembok, teras bertiang, atap limas, dan papan nama. Mengembalikan ukuran pentingnya. */
function gedung(b: Builder, t: L.Tapak, g: Gaya) {
  const G = new Gedung(b, t), teras = g.teras ?? 1.9, H = g.tinggi ?? 3.1, y0 = 0.25, w = t.w - 0.9, z0 = -t.d / 2 + 0.35, z1 = t.d / 2 - teras, d = z1 - z0, zc = (z0 + z1) / 2;
  G.kotak('ubin', t.w, y0, t.d, 0, 0, 0, [0.95, 0.93, 0.9], 1.2);
  G.kotak(g.dinding, w, H, d, 0, y0, zc, g.cat, H);
  G.atap(t.w + 1.3, t.d + 1.3, g.atapTinggi ?? 2.1, Math.max(0.8, t.w - t.d + 0.6), y0 + H, 0, g.atap);
  const di = (f: () => void) => G.di(() => b.pakai(g.kulit ?? 'tembok', f));
  di(() => {
    b.box(w - 0.1, H - 0.1, d - 0.1, 0, y0, zc, 0xe9e2d2); // pembuat bayangan di dalam dinding
    b.box(w + 0.06, 0.85, d + 0.06, 0, y0, zc, g.lis); b.collide(w, d, 0, zc, H + 1); b.occlude(w - 0.2, d - 0.2, 0, zc, y0 + H - 0.1, y0);
    const zf = z1 + 0.04, pintu = g.pintuDi ?? [0], jendela = g.jendelaDi ?? [-w / 4 - 0.4, w / 4 + 0.4];
    const daun = new THREE.Color(g.pintu), terang = daun.clone().multiplyScalar(1.45).getHex(), gelap = daun.clone().multiplyScalar(0.55).getHex();
    b.pakai(0.3 * daun.r + 0.6 * daun.g + 0.1 * daun.b > 0.7 ? 'tembok' : 'cat', () => pintu.forEach(daunPintu)); // pintu putih: catnya kusam, bukan mengelupas sampai kelabu
    function daunPintu(x: number) {
      b.box(1.3, 2.25, 0.08, x, y0, zf - 0.02, 0xf3ead6); b.box(1.05, 2.1, 0.1, x, y0, zf, g.pintu); b.box(0.018, 2.06, 0.02, x, y0 + 0.02, zf + 0.045, gelap); // dua daun pintu berpanel
      for (const s of [-0.26, 0.26]) for (const [y, h] of [[0.16, 0.72], [1.16, 0.8]]) { b.box(0.37, h, 0.02, x + s, y0 + y, zf + 0.045, gelap); b.box(0.29, h - 0.08, 0.03, x + s, y0 + y + 0.04, zf + 0.05, terang); }
      b.box(0.06, 0.16, 0.06, x + 0.38, y0 + 1, zf + 0.06, 0xd9b45c); }
    if (g.jendelaKayu) for (const x of jendela) b.prop('jendela', x, y0 + 1.66, z1 + 0.005); else for (const x of jendela) { b.box(1.7, 1.3, 0.08, x, y0 + 1.05, zf - 0.02, 0xf3ead6); b.pakai(null, () => b.box(1.5, 1.1, 0.1, x, y0 + 1.15, zf, KACA)); b.box(0.06, 1.1, 0.12, x, y0 + 1.15, zf, 0xf3ead6); b.box(1.5, 0.06, 0.12, x, y0 + 1.67, zf, 0xf3ead6); b.box(1.9, 0.07, 0.2, x, y0 + 0.99, zf + 0.03, 0xe3d8c0); b.pakai('besi', () => { for (const s of [-0.56, -0.37, -0.19, 0.19, 0.37, 0.56]) b.box(0.022, 1.1, 0.022, x + s, y0 + 1.15, zf + 0.07, 0xe9e2d2); }); } // ambang dan teralis
    // tiang teras dan balok di atasnya
    const n = Math.max(2, Math.round(t.w / 2.8)), zt = t.d / 2 - 0.22;
    for (let i = 0; i <= n; i++) { const x = -t.w / 2 + 0.22 + (i / n) * (t.w - 0.44); b.box(0.2, H, 0.2, x, y0, zt, 0xf3ead6); b.box(0.3, 0.5, 0.3, x, y0, zt, g.lis); b.box(0.35, 0.05, 0.35, x, y0 + 0.5, zt, 0xe3d8c0); b.box(0.28, 0.08, 0.28, x, y0 + H - 0.32, zt, 0xe3d8c0); b.collide(0.2, 0.2, x, zt, H); }
    b.box(t.w - 0.2, 0.22, 0.24, 0, y0 + H - 0.22, zt, 0xf3ead6);
    b.sign(g.papan, Math.min(t.w * 0.62, 6.5), 0.62, 0, y0 + H - 0.52, zt + 0.13, g.bg, g.fg, 0, true);
    // anak tangga
  });
  for (const x of g.pintuDi ?? [0]) { G.kotak('semen', 1.8, 0.13, 0.35, x, 0, t.d / 2 + 0.17); L.catatLantai({ ...L.diTapak(t, x, t.d / 2 + 0.17), rot: t.rot }, 1.8, 0.35, 0.13, 'beton'); }
  return { G, y0, H, w, z0, z1, zc, zt: t.d / 2 - 0.22, teras };
}
/** Batang bulat dari titik a ke titik c. */
export const batang = (b: Builder, a: V3, c: V3, r: number, warna: number, seg = 6) => {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  b.add(new THREE.CylinderGeometry(r, r, d.length(), seg), warna, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, [e.x, e.y, e.z]);
};
/** Sepasang sandal jepit: tapak lonjong dua lapis dan tali berbentuk V. Ujung jarinya menghadap +z. */
export const sandal = (b: Builder, x: number, y: number, z: number, rot: number, warna: number) => {
  const tapak = (k: number, tebal: number) => {
    const g = new THREE.Shape(); g.moveTo(0, -0.125 * k); g.bezierCurveTo(0.05 * k, -0.125 * k, 0.042 * k, -0.04 * k, 0.045 * k, 0.02 * k); g.bezierCurveTo(0.062 * k, 0.1 * k, 0.03 * k, 0.13 * k, 0, 0.13 * k);
    g.bezierCurveTo(-0.03 * k, 0.13 * k, -0.062 * k, 0.1 * k, -0.045 * k, 0.02 * k); g.bezierCurveTo(-0.042 * k, -0.04 * k, -0.05 * k, -0.125 * k, 0, -0.125 * k);
    return new THREE.ExtrudeGeometry(g, { depth: tebal, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, tebal, 0);
  };
  b.at(x, y, z, rot, () => { for (const s of [-1, 1]) b.at(s * 0.07, 0, s * 0.015, s * 0.1, () => {
    b.add(tapak(1, 0.018), warna, 0, 0.001, 0); b.add(tapak(0.94, 0.006), 0xeeeade, 0, 0.019, 0);
    for (const o of [-1, 1]) { batang(b, [0, 0.022, 0.075], [o * 0.024, 0.052, 0.03], 0.0065, warna, 5); batang(b, [o * 0.024, 0.052, 0.03], [o * 0.044, 0.02, -0.03], 0.0065, warna, 5); }
  }); });
};
/** Tiang bendera: umpak dua tingkat, kuncup kuningan, tali, dan Merah Putih yang berkibar. */
const tiangBendera = (G: Gedung, x: number, z: number, h = 7) => {
  const b = G.b; G.kotak('semen', 0.7, 0.18, 0.7, x, 0, z); G.kotak('semen', 0.46, 0.2, 0.46, x, 0.18, z, [1.1, 1.08, 1.04]); b.collide(0.45, 0.45, x, z, 3);
  b.pakai('besi', () => b.cyl(0.055, 0.04, h, x, 0.3, z, 0xe5e8eb, 8)); b.blob(0.09, x, h + 0.37, z, 0xe3b13e);
  batang(b, [x + 0.075, 1.25, z], [x + 0.075, h + 0.2, z], 0.008, 0xd8d2c4, 4); b.box(0.13, 0.04, 0.04, x + 0.07, 1.22, z, 0x6b6f75);
  // satu kain, bukan dua: merah dan putihnya melambai bersama
  kainBendera(b, { x: x + 0.08, y: h + 0.24, z, w: 1.5, h: 1, warna: (_, v) => (v < 0.5 ? 0xd9322d : 0xf7f4ee), kibar: 0.13 });
};
/** Gapura kampung: dua pilar bercat merah putih dengan umpak dan kemuncak, balok berpapan nama, dan atap genteng kecil. */
export function gapura(b: Builder, x: number, z: number, rot: number) {
  const G = new Gedung(b, { x, z, rot } as L.Tapak), merah = W(0xd9453c), krem = W(0xf6ecd4), putih = W(0xfbf7ee);
  for (const s of [-1, 1]) {
    const px = s * 2.7;
    G.kotak('semen', 1.3, 0.3, 1.3, px, 0, 0); G.kotak('plester', 1.12, 0.14, 1.12, px, 0.3, 0, putih);
    G.kotak('plester', 0.95, 1.5, 0.95, px, 0.44, 0, merah); G.kotak('plester', 1.06, 0.12, 1.06, px, 1.94, 0, putih);
    G.kotak('plester', 0.9, 2.3, 0.9, px, 2.06, 0, krem); G.kotak('plester', 1.12, 0.14, 1.12, px, 4.36, 0, merah);
    G.kotak('plester', 0.9, 0.95, 0.9, px, 4.5, 0, krem); G.kotak('plester', 1.16, 0.14, 1.16, px, 5.45, 0, putih);
    G.di(() => {
      b.cyl(0.66, 0.03, 0.6, px, 5.59, 0, 0xd9453c, 4, [0, Math.PI / 4, 0]); b.blob(0.13, px, 6.28, 0, 0xe3b13e);
      // garis bata timbul di badan pilar
      for (const y of [2.6, 3.2, 3.8]) for (const q of [-1, 1]) b.box(0.6, 0.05, 0.02, px, y, q * 0.46, 0xe9dcc0);
      b.collide(1.1, 1.1, px, 0, 4.6);
    });
  }
  G.kotak('plester', 4.5, 0.86, 0.5, 0, 4.5, 0, merah, 1.5);
  G.di(() => {
    for (const y of [4.42, 5.36]) b.box(4.5, 0.08, 0.6, 0, y, 0, 0xfbf7ee);
    for (const q of [1, -1]) b.sign('DIRGAHAYU RI · GANG MELATI', 4.3, 0.56, 0, 4.93, q * 0.26, '#d9453c', '#ffffff', q > 0 ? 0 : Math.PI, true);
    // lampu gantung di bawah balok
    for (const s of [-1.2, 1.2]) { b.box(0.02, 0.3, 0.02, s, 4.12, 0, 0x3b3d42); b.cyl(0.07, 0.11, 0.2, s, 3.94, 0, 0x3b3d42, 6); b.light(0.12, 0.14, 0.12, s, 3.82, 0, 0xffd68a, 'lampu'); }
  });
  G.atap(5.3, 1.15, 0.42, 4.5, 5.44, 0, 0xc8603a, 1.2);
}
/** Bangku teras. Yang dicat terang catnya sudah mengelupas sampai kayunya terlihat. */
const bangku = (b: Builder, x: number, y: number, z: number, w = 1.6, c = 0x8a5a35) => { b.pakai(c > 0xc00000 ? 'cat' : 'kayu', () => { b.box(w, 0.07, 0.36, x, y + 0.4, z, c); for (const s of [-1, 1]) b.box(0.07, 0.4, 0.32, x + s * (w / 2 - 0.12), y, z, c); }); tempatDuduk(b, w, 0.36, x, z, y + 0.47); };
/** Titik bebas di depan bangunan: tidak di jalan, tidak di bangunan lain. */
const bebas = (t: L.Tapak, u: number, v: number, m = 0.6) => { const p = L.diTapak(t, u, v); return L.tepiJalan(p.x, p.z) > m && !L.tertutup(p.x, p.z, m, t) && L.keSaluran(p.x, p.z) > 2 + m; };

export function pusat(b: Builder) {
  const P = L.PUSAT;

  // --- balai desa: pendopo terbuka di depan, kantor di belakang ---
  {
    const t = P.balai, k = gedung(b, t, { dinding: 'tembok', cat: [1, 0.97, 0.88], lis: 0x7a4a2c, pintu: 0x6b4226, papan: 'BALAI DESA SUKAMAJU', bg: '#7a4a2c', fg: '#f6e7b8', jendelaKayu: true, teras: 3.4, atapTinggi: 1.5, atap: 0xa84e30 });
    // atap tumpang di tengah seperti joglo
    k.G.atap(t.w * 0.55, t.d * 0.55, 1.9, 0.9, k.y0 + k.H + 1.05, 0, 0xb5502f);
    k.G.kotak('kayu', t.w * 0.5, 0.75, t.d * 0.5, 0, k.y0 + k.H + 0.45, 0, [0.8, 0.7, 0.6]);
    k.G.di(() => {
      b.pakai('kayu', () => { for (const x of [-2.4, 2.4]) { b.box(0.26, k.H, 0.26, x, k.y0, k.z1 + 1.5, 0x7a4a2c); b.collide(0.26, 0.26, x, k.z1 + 1.5, k.H); } });
      bangku(b, -3.2, k.y0, k.z1 + 0.6, 2); bangku(b, 3.2, k.y0, k.z1 + 0.6, 2);
      // papan pengumuman dan kentongan
      if (bebas(t, -t.w / 2 - 1.2, t.d / 2 + 0.8)) { const x = -t.w / 2 - 1.2, z = t.d / 2 + 0.8; b.pakai('kayu', () => { for (const s of [-0.7, 0.7]) b.box(0.08, 1.9, 0.08, x + s, 0, z, 0x6b4226); b.box(1.8, 0.08, 0.3, x, 1.9, z, 0xb5502f); }); b.pakai('cat', () => b.box(1.6, 1, 0.06, x, 0.9, z, 0x2f6b4a)); for (let i = 0; i < 5; i++) b.box(0.3, 0.38, 0.02, x - 0.55 + (i % 3) * 0.5, 1 + Math.floor(i / 3) * 0.45, z + 0.04, [0xffffff, 0xf7e3a1, 0xf2b7bd][i % 3]); b.collide(1.6, 0.2, x, z, 2); }
      b.pakai('kayu', () => b.cyl(0.11, 0.11, 0.8, t.w / 2 - 0.7, k.y0 + 1.6, k.zt - 0.5, 0x8a5a35, 7)); b.box(0.03, 0.5, 0.03, t.w / 2 - 0.7, k.y0 + 2.4, k.zt - 0.5, 0x33373c);
      if (bebas(t, 4.2, t.d / 2 + 2.6)) tiangBendera(k.G, 4.2, t.d / 2 + 2.6); // di samping halaman, tidak di depan pintu tempat Pak RT ditemui
    });
  }

  // --- SD: tiga kelas berderet ---
  {
    const t = P.sd, k = gedung(b, t, { dinding: 'tembok', cat: [1, 0.97, 0.84], lis: 0xb8443a, pintu: 0xb8443a, papan: 'SD NEGERI 01 SUKAMAJU', bg: '#b8443a', fg: '#ffffff', teras: 2, jendelaKayu: true, pintuDi: [-6.6, -1.1, 4.4], jendelaDi: [-4.3, 1.2, 6.7], atap: 0xc4552f });
    k.G.di(() => {
      for (const [x, n] of [[-6.6, 'I-II'], [-1.1, 'III-IV'], [4.4, 'V-VI']] as const) b.sign('KELAS ' + n, 1.5, 0.3, x, k.y0 + 2.62, k.z1 + 0.08, '#fdf3d0', '#7a2c24', 0, true);
      bangku(b, -2.8, k.y0, k.z1 + 0.35, 1.8); bangku(b, 2.9, k.y0, k.z1 + 0.35, 1.8);
      // lonceng dari pelek
      const ruas = (t.w - 0.44) / Math.max(2, Math.round(t.w / 2.8)); b.prop('lonceng_sd', t.w / 2 - 0.22 - ruas * 0.5, k.y0 + k.H - 0.22, k.zt); // tergantung di balok teras, di tengah dua tiang
      if (bebas(t, 0, t.d / 2 + 4)) tiangBendera(k.G, 0, t.d / 2 + 4, 8);
      for (const x of [-6, 6]) if (bebas(t, x, t.d / 2 + 1.6, 0.3)) { b.prop('pot_sd', x, 0, t.d / 2 + 1.6, x); b.collide(0.84, 0.84, x, t.d / 2 + 1.6, 1.2); }
    });
  }

  // --- TK: cat warna-warni dan mainan di halaman ---
  {
    const t = P.tk, k = gedung(b, t, { dinding: 'tembok', cat: [1, 0.95, 0.75], lis: 0x3f8fd9, pintu: 0xe8534f, papan: 'TK MELATI', bg: '#3f8fd9', fg: '#fff7d6', atap: 0xd0683c });
    k.G.di(() => {
      const warna = [0xe8534f, 0xf4c542, 0x58b368, 0x3f8fd9, 0xf08fb0];
      b.pakai('tembok', () => { for (let i = 0; i < 9; i++) b.box(0.5, 0.5, 0.03, -k.w / 2 + 0.6 + i * ((k.w - 1.2) / 8), k.y0 + 0.1 + (i % 2) * 0.12, k.z1 + 0.05, warna[i % 5], [0, 0, 0.78]); });
      const zh = t.d / 2 + 2.4;
      if (bebas(t, -2.2, zh, 1)) b.pakai('besi', () => { // ayunan: rangka pipa berbentuk A. Rantai dan dudukannya bergerak, dibuat di game/mainan.ts
        const x = -2.2, H = AYUN.H; AYUNAN.push(b.letak(x, zh));
        for (const s of [-1.25, 1.25]) {
          for (const q of [-0.75, 0.75]) { batang(b, [x + s, H, zh], [x + s * 1.08, 0, zh + q], 0.045, s < 0 ? 0x3f8fd9 : 0xe8534f, 7); b.cyl(0.07, 0.07, 0.05, x + s * 1.08, 0, zh + q, 0x6b6f75, 7); }
          batang(b, [x + s * 1.05, 0.8, zh - 0.47], [x + s * 1.05, 0.8, zh + 0.47], 0.03, 0xf4c542, 6);
        }
        batang(b, [x - 1.33, H, zh], [x + 1.33, H, zh], 0.05, 0xf4c542, 8);
        for (const s of AYUN.x) for (const d of [-AYUN.tali, AYUN.tali]) b.cyl(0.03, 0.03, 0.05, x + s + d, H - 0.07, zh, 0x55585c, 6);
        b.collide(0.25, 1.6, x - 1.3, zh, 2); b.collide(0.25, 1.6, x + 1.3, zh, 2);
      });
      if (bebas(t, 2.2, zh, 1)) b.pakai('besi', () => { // perosotan: menara beratap, tangga, dan papan luncur melengkung
        const x = 2.2, Hp = LUNCUR.H, Ht = Hp + LUNCUR.tiang, zp = zh - 0.9; PEROSOTAN.push(b.letak(x, zp));
        for (const s of [-0.4, 0.4]) { for (const q of [-0.4, 0.4]) batang(b, [x + s, 0, zp + q], [x + s, Ht, zp + q], 0.04, 0x3f8fd9, 7); batang(b, [x + s, Hp + 0.5, zp - 0.4], [x + s, Hp + 0.5, zp + 0.4], 0.028, 0xe8534f, 6); }
        b.box(0.9, 0.06, 0.9, x, Hp - 0.06, zp, 0xf4c542); b.roof(1.15, 1.15, 0.42, 0, x, Ht, zp, 0xe8534f);
        for (const s of [-0.3, 0.3]) batang(b, [x + s, 0, zp - 1.05], [x + s, Hp + 0.3, zp - 0.42], 0.03, 0x58b368, 6);
        for (let i = 1; i <= LUNCUR.anak; i++) { const f = (Hp * i) / (LUNCUR.anak + 1), zz = zp + tanggaZ(f); batang(b, [x - 0.3, f, zz], [x + 0.3, f, zz], 0.024, 0xf4c542, 6); }
        const lintas = (f: number): [number, number] => { const [z, y] = lintasan(f); return [zp + z, y]; };
        for (let i = 0; i < 7; i++) {
          const [z0, y0] = lintas(i / 7), [z1, y1] = lintas((i + 1) / 7), len = Math.hypot(z1 - z0, y1 - y0) + 0.03, a = Math.atan2(y0 - y1, z1 - z0), cz = (z0 + z1) / 2, cy = (y0 + y1) / 2;
          b.box(0.62, 0.04, len, x, cy - 0.02, cz, 0xf4c542, [a, 0, 0]); for (const s of [-0.33, 0.33]) b.box(0.05, 0.2, len, x + s, cy - 0.02, cz, 0xe8534f, [a, 0, 0]);
        }
        for (const f of [0.45, 0.93]) { const [zt, yt] = lintas(f); for (const s of [-0.3, 0.3]) batang(b, [x + s, 0, zt], [x + s, yt, zt], 0.03, 0x3f8fd9, 6); }
        { const [zu, yu] = lintas(1); b.box(0.71, yu + 0.06, 0.07, x, 0, zu + 0.02, 0xe8534f); b.pakai('semen', () => b.box(0.9, 0.05, 0.55, x, 0, zu + 0.08, 0xa9a79f)); } // ujungnya bertumpu di alas semen
        b.collide(0.95, 0.95, x, zp, 0.9); b.collide(0.66, 0.5, x, zp - 0.72, 0.9); b.collide(0.8, 2.5, x, zp + 1.7, 0.7);
      });
    });
  }

  // --- puskesmas ---
  {
    const t = P.puskesmas, k = gedung(b, t, { dinding: 'tembok', cat: [1, 1, 0.98], lis: 0x2f9e6b, pintu: 0xf3ead6, papan: 'PUSKESMAS PEMBANTU', bg: '#ffffff', fg: '#2f9e6b', atap: 0x5a9a7c });
    k.G.di(() => {
      // palang hijau di cakram putih, tegak di tepi atap dan ditopang dua batang besi ke genteng
      const yc = k.y0 + k.H + 0.66, zc = t.d / 2 + 0.6;
      b.pakai('besi', () => {
      for (const [r, d, w] of [[0.6, 0.08, 0x2f9e6b], [0.53, 0.1, 0xfbf7ee]]) b.add(new THREE.CylinderGeometry(r, r, d, 28), w, 0, yc, zc, [Math.PI / 2, 0, 0]);
      b.box(0.7, 0.22, 0.05, 0, yc - 0.11, zc + 0.06, 0x2f9e6b); b.box(0.22, 0.7, 0.05, 0, yc - 0.35, zc + 0.06, 0x2f9e6b);
      for (const s of [-0.3, 0.3]) batang(b, [s, yc + 0.2, zc - 0.03], [s, yc + 0.12, zc - 1.6], 0.025, 0x8d9299);
      });
      bangku(b, -2.3, k.y0, k.z1 + 0.4, 1.9, 0xe9e2d2); bangku(b, 2.3, k.y0, k.z1 + 0.4, 1.9, 0xe9e2d2);
      b.box(0.5, 0.7, 0.03, 1.2, k.y0 + 1.3, k.z1 + 0.06, 0xf7e3a1); b.box(0.5, 0.7, 0.03, -1.2, k.y0 + 1.3, k.z1 + 0.06, 0xc7e6f2);
    });
  }

  // --- KUD: gudang dengan pintu geser dan tumpukan karung ---
  {
    const t = P.kud, k = gedung(b, t, { dinding: 'plester', cat: [1, 0.95, 0.8], lis: 0x58763a, pintu: 0x58763a, papan: 'KUD TANI MAKMUR', bg: '#f4c542', fg: '#3d5226', jendelaKayu: true, pintuDi: [-2.3], jendelaDi: [-0.4], tinggi: 3.4 });
    k.G.kotak('seng', 2.6, 2.5, 0.1, 2, k.y0, k.z1 + 0.05, [0.75, 0.82, 0.8], 1.2);
    k.G.di(() => {
      const r = rng(5);
      for (let i = 0; i < 9; i++) { const lay = Math.floor(i / 4); karung(b, i % 3 ? 'pupuk' : 'goni', -0.55 + (i % 4) * 0.52 + (lay % 2) * 0.24, k.y0 + lay * TEBAL_KARUNG * 0.78, k.z1 + 0.68 + r() * 0.04, Math.PI / 2 + (r() - 0.5) * 0.14, { s: 0.78, ragam: i }); }
      b.pakai('besi', () => { b.box(0.5, 0.9, 0.4, 3.3, k.y0, k.z1 + 0.7, 0x4f7fc0); b.box(0.7, 0.05, 0.5, 3.3, k.y0 + 0.9, k.z1 + 0.7, 0x8d9299); }); b.collide(0.66, 0.46, 3.3, k.z1 + 0.7, 1.1); b.collide(2.7, 0.44, 0.48, k.z1 + 0.8, 0.9); // timbangan dan tumpukan karungnya
      bangku(b, -1.4, k.y0, k.z1 + 0.4, 0.85); // untuk yang menjaga, di antara pintu dan karung
    });
  }

  // --- warnet ---
  {
    const t = P.warnet, k = gedung(b, t, { dinding: 'tembok_biru', kulit: 'plester', lis: 0x2b4f8a, pintu: 0x2b4f8a, papan: 'WARNET KAMPUNG.NET', bg: '#1f3a6b', fg: '#7fe3ff', pintuDi: [-1.9], jendelaDi: [], atap: 0x7f8fb0 });
    k.G.di(() => {
      // kaca lebar, dari luar terlihat deretan layar
      b.box(3.4, 1.6, 0.08, 1, k.y0 + 0.85, k.z1 + 0.02, 0xf3ead6); b.box(3.2, 1.4, 0.1, 1, k.y0 + 0.95, k.z1 + 0.04, 0x2a3f5c);
      for (let i = 0; i < 4; i++) b.light(0.5, 0.36, 0.02, -0.2 + i * 0.8, k.y0 + 1.25, k.z1 + 0.1, 0x7fd8ff, 'layar');
      // layarnya menerangi dinding, lantai teras, dan tanah di depannya
      const di = (u: number, y: number, v: number): [number, number, number] => { const q = L.diTapak(t, u, v); return [q.x, y, q.z]; }, zd = t.d / 2, biru = 0x8fd8ff;
      catatBidang({ sudut: [di(-1.6, k.y0 + 0.9, k.z1 + 0.012), di(3.05, k.y0 + 0.9, k.z1 + 0.012), di(3.05, k.y0 + k.H - 0.25, k.z1 + 0.012), di(-1.6, k.y0 + k.H - 0.25, k.z1 + 0.012)], pusat: [0.56, 0.3], cat: biru, kuat: 2.6 });
      catatBidang({ sudut: [di(-2.2, k.y0 + 0.006, k.z1), di(3.4, k.y0 + 0.006, k.z1), di(3.4, k.y0 + 0.006, zd), di(-2.2, k.y0 + 0.006, zd)], pusat: [0.57, 0.3], cat: biru, kuat: 5 });
      catatBidang({ sudut: [di(-3, 0.03, zd + 0.02), di(5, 0.03, zd + 0.02), di(5, 0.03, zd + 3.2), di(-3, 0.03, zd + 3.2)], pusat: [0.5, 0], cat: biru, kuat: 2.2 });
      b.sign('Rp2.000 / JAM', 1.9, 0.34, 1, k.y0 + 0.42, k.z1 + 0.08, '#f4c542', '#1f3a6b', 0, true);
      // parabola di atap
      b.cyl(0.04, 0.04, 1.1, k.w / 2 - 0.8, k.y0 + k.H + 1.1, -0.6, 0x8d9299, 5); b.add(new THREE.SphereGeometry(0.7, 12, 5, 0, 6.2832, 0, 0.9), 0xdfe3e6, k.w / 2 - 0.8, k.y0 + k.H + 2.75, -0.6, [2.5, 0, 0.3]);
      // sandal pengunjung di depan pintu, dilepas asal saja
      for (let i = 0; i < 4; i++) sandal(b, -2.85 + i * 0.36, k.y0, k.z1 + 0.5 + (i % 2) * 0.16, Math.PI + [0.15, -0.4, 0.3, -0.1][i], [0x3f8fd9, 0xe8534f, 0x33373c, 0x58b368][i]);
      bangku(b, 2.4, k.y0, k.z1 + 0.45, 1.5);
    });
  }

  // --- rumah Mbah Kakung: rumah tua berdinding papan di tengah sawah ---
  {
    const t = P.engkong, k = gedung(b, t, { dinding: 'kayu', cat: [0.72, 0.62, 0.52], kulit: 'kayu', lis: 0x4a3324, pintu: 0x3d2a1c, papan: 'MAHMUD', bg: '#4a3324', fg: '#d9c9a0', teras: 2.3, atap: 0x8a5a42, atapTinggi: 2.5 });
    k.G.di(() => {
      // kursi goyang, lampu minyak, dan sangkar burung
      const x = -2, z = k.z1 + 1, y = k.y0, kayu = 0x7a4c2b, tua = 0x55331d;
      for (const s of [-0.29, 0.29]) {
        // lengkung goyang dari tiga ruas, kaki, sandaran tangan, dan tiang sandaran
        b.box(0.05, 0.045, 0.5, x + s, y + 0.01, z, tua); b.box(0.05, 0.045, 0.32, x + s, y + 0.05, z + 0.39, tua, [-0.3, 0, 0]); b.box(0.05, 0.045, 0.36, x + s, y + 0.055, z - 0.41, tua, [0.32, 0, 0]);
        b.box(0.05, 0.4, 0.05, x + s, y + 0.05, z + 0.2, kayu); b.box(0.05, 0.4, 0.05, x + s, y + 0.05, z - 0.22, kayu);
        b.box(0.05, 0.2, 0.05, x + s, y + 0.47, z + 0.2, kayu); b.box(0.075, 0.035, 0.58, x + s, y + 0.66, z - 0.03, tua);
        b.box(0.05, 0.8, 0.05, x + s, y + 0.44, z - 0.31, kayu, [-0.2, 0, 0]);
      }
      for (let i = 0; i < 5; i++) b.box(0.6, 0.03, 0.09, x, y + 0.44, z - 0.2 + i * 0.105, kayu);
      for (let i = -2; i <= 2; i++) b.box(0.075, 0.6, 0.025, x + i * 0.105, y + 0.52, z - 0.315, kayu, [-0.2, 0, 0]);
      b.box(0.66, 0.1, 0.045, x, y + 1.14, z - 0.39, tua, [-0.2, 0, 0]); tempatDuduk(b, 0.62, 0.6, x, z, y + 0.47, { sandar: true, depan: 0.26, naik: false }); b.collide(0.66, 0.24, x, z - 0.42, 1.2);
      b.cyl(0.07, 0.05, 0.16, 2.6, k.y0 + 2.2, k.zt - 0.3, 0x8d6b2c, 6); b.light(0.07, 0.12, 0.07, 2.6, k.y0 + 2.36, k.zt - 0.3, 0xffc36b, 'api');
      b.cyl(0.2, 0.2, 0.34, 0.9, k.y0 + 2.1, k.zt - 0.2, 0xc9a84e, 8); b.cyl(0.02, 0.2, 0.14, 0.9, k.y0 + 2.44, k.zt - 0.2, 0xc9a84e, 8);
      // pagar bambu yang sudah miring
      for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1 && bebas(t, i * 0.9, t.d / 2 + 2.6, 0.2)) b.box(0.07, 0.95 + (i % 3) * 0.08, 0.07, i * 0.9, 0, t.d / 2 + 2.6, 0xc9a84e, [0, 0, ((i * 7) % 5) * 0.03 - 0.06]);
      for (const s of [-1, 1]) b.box(4.2, 0.06, 0.05, s * 3.3, 0.6, t.d / 2 + 2.6, 0xb8963f), b.collide(4.2, 0.1, s * 3.3, t.d / 2 + 2.6, 1);
    });
    const p = L.diTapak(t, -t.w / 2 - 3.5, -1); tree(b, p.x, p.z, 4, 1.25);
  }

  // --- beringin, dengan bibir batu ---
  const ber = L.BERINGIN;
  beringin(b, ber.x, ber.z, 3);
  b.at(ber.x, 0, ber.z, 0, () => {
    b.prop('bak_beringin', 0, 0, 0);
    // bibirnya bisa diduduki dari luar; tanah di dalamnya lebih rendah sedikit dari bibir
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; b.at(Math.sin(a) * 2.3, 0, Math.cos(a) * 2.3, a, () => tempatDuduk(b, 1.24, 0.5, 0, 0, 0.45)); }
    for (let i = 0; i < 6; i++) b.at(0, 0, 0, (i * Math.PI) / 6, () => b.collide(4.14, 1.12, 0, 0, 0.4, 0, 0.37));
    b.collide(1.7, 1.7, 0, 0, 4);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; b.prop('rumput', Math.sin(a) * 2.72, 0, Math.cos(a) * 2.72, a, 0.7 + (i % 3) * 0.15); }
  });

  // --- makam: tembok rendah, nisan berjajar menghadap utara, kamboja ---
  {
    const M = L.MAKAM, cx = M.reduce((s, q) => s + q[0], 0) / M.length, cz = M.reduce((s, q) => s + q[1], 0) / M.length, masuk = L.jalur('makam'), ujung = { x: masuk.x[masuk.x.length - 1], z: masuk.z[masuk.z.length - 1] };
    b.prop('makam_tembok', cx, 0, cz); const GERBANG = 2.45; // bentuk dan gapuranya di tools/blender/desa.py
    M.forEach((p, i) => {
      const q = M[(i + 1) % M.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), rot = Math.atan2(p[1] - q[1], q[0] - p[0]), dari = i ? 0 : GERBANG;
      b.at(p[0], 0, p[1], rot, () => {
        b.collide(len - dari, 0.26, (len + dari) / 2, 0, 0.9); for (const x of i ? [0] : [0, GERBANG]) b.collide(0.42, 0.42, x, 0, i ? 1.1 : 2.2);
        // dua daun pintu yang terbuka ke dalam
        if (!i) { const dalam = Math.sin(rot) * (cx - p[0]) + Math.cos(rot) * (cz - p[1]) > 0 ? 1 : -1; for (const x of [0.33, GERBANG - 0.33]) b.collide(0.2, 0.95, x, dalam * 0.67, 1.1); }
      });
    });
    const r = rng(11), KAMBOJA = [[-5.5, -1, 1], [4.5, -4.5, 2], [1, 3.6, 3]];
    for (let x = cx - 8; x <= cx + 8; x += 1.9) for (let z = cz - 7; z <= cz + 7; z += 2.7) {
      if (!L.dalamPoligon(M, x - 1.1, z - 1.5) || !L.dalamPoligon(M, x + 1.1, z + 1.5) || !L.dalamPoligon(M, x + 1.1, z - 1.5) || !L.dalamPoligon(M, x - 1.1, z + 1.5) || Math.hypot(x - ujung.x, z - ujung.z) < 4) continue; // lega di belakang gapura
      if (Math.abs(x - M[1][0] + 3) < 0.95 && Math.abs(z - M[1][1] + 4) < 1.45) continue; // tempat Pak Marto menyapu (game/giliranWarga.ts)
      if (KAMBOJA.some(([dx, dz]) => Math.abs(x - cx - dx) < 0.9 && Math.abs(z - cz - dz) < 1.4)) continue;
      const jenis = r(), nama = jenis < 0.4 ? 'nisan_b' : jenis < 0.78 ? 'nisan_a' : 'nisan_c';
      b.at(x, 0, z, r() * 0.12 - 0.06, () => { b.prop(nama, 0, 0, 0, 0, 0.94 + r() * 0.1); b.collide(0.9, 1.9, 0, 0, 0.36); if (jenis < 0.55) b.prop('rumput', r() < 0.5 ? -0.62 : 0.62, 0, r() * 1.4 - 0.7, r() * 6, 0.6 + r() * 0.3); });
    }
    for (const [dx, dz, s] of KAMBOJA) if (L.dalamPoligon(M, cx + dx, cz + dz)) kamboja(b, cx + dx, cz + dz, s);
  }

  // --- kebun bambu: rumpun rapat dengan lapangan kecil di tengahnya untuk markas (world/tempat.ts) ---
  {
    const K = L.KEBUN_BAMBU, cx = K.reduce((s, q) => s + q[0], 0) / K.length, cz = K.reduce((s, q) => s + q[1], 0) / K.length, r = rng(23), M = L.TEMPAT.markas;
    // depan gubuknya lapang, dan ada celah ke jalan setapak di barat
    const diMarkas = (x: number, z: number) => { const { u, v } = L.keTapak(M, x, z); return Math.abs(u) < (v > 0 ? 5.6 : 2.9) && v > -2.6 && v < 8.4; };
    for (let x = cx - 14, i = 0; x <= cx + 14; x += 3.1) for (let z = cz - 22; z <= cz + 22; z += 3.1, i++) {
      const px = x + r() * 1.6 - 0.8, pz = z + r() * 1.6 - 0.8;
      if (!L.dalamPoligon(K, px, pz) || diMarkas(px, pz) || L.tepiJalan(px, pz) < 1.6 || L.keSaluran(px, pz) < 3) continue;
      bamboo(b, px, pz, 300 + i);
    }
  }

  // --- rumah jaga pintu air (Bab 7) ---
  {
    const q = L.padaJalan(L.SALURAN, 13, -4.2), t: L.Tapak = { x: q.x, z: q.z, rot: q.rot + Math.PI / 2, w: 3, d: 2.6 }, G = new Gedung(b, t);
    G.kotak('semen', 3, 0.2, 2.6, 0, 0, 0); G.kotak('plester', 2.6, 2.2, 2.2, 0, 0.2, 0, [0.9, 0.93, 0.88], 2.2); G.atap(3.8, 3.4, 1, 0.6, 2.4, 0, 0x9a7a66);
    G.di(() => { b.box(2.5, 2.1, 2.1, 0, 0.2, 0, 0xd9d6c8); b.pakai('cat', () => b.box(0.8, 1.8, 0.06, 0, 0.2, 1.12, 0x4f6f8a)); b.collide(2.6, 2.2, 0, 0, 3); b.sign('PINTU AIR', 1.6, 0.3, 0, 2.15, 1.13, '#4f6f8a', '#ffffff', 0, true); });
  }
}
