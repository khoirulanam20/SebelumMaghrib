import * as THREE from 'three';
import { tempatDuduk } from './benda';
import { Builder, rng } from './builder';
import { batang } from './pusat';

const DARK = 0x5b3b26, GLASS = 0x8fd0e8;

export { palm, banana, tree, bamboo, bush } from './tumbuhan';

/** Letak kabel di tiang jalan desa: jarak isolator dari sumbu tiang dan tingginya. */
export const KABEL = { samping: 0.88, tinggi: 7.19 };
export function pole(b: Builder, x: number, z: number) {
  b.cyl(0.2, 0.17, 0.22, x, 0, z, 0x9b988f, 10); b.cyl(0.14, 0.1, 7.5, x, 0, z, 0x8d9299, 10); b.cyl(0.115, 0.03, 0.07, x, 7.5, z, 0x7a7f86, 10);
  b.box(0.1, 0.1, 2, x + 0.14, 6.9, z, 0x6f747b); b.cyl(0.125, 0.125, 0.06, x, 6.92, z, 0x565b61, 10); b.cyl(0.128, 0.128, 0.06, x, 6.36, z, 0x565b61, 10);
  for (const s of [-1, 1]) {
    batang(b, [x + 0.12, 6.4, z], [x + 0.14, 6.92, z + s * 0.6], 0.022, 0x565b61);
    // isolator keramik: pasak, dua piringan, dan alur tempat kabel diikat
    const q = z + s * KABEL.samping; b.cyl(0.018, 0.018, 0.08, x + 0.14, 6.99, q, 0x4a4e53, 6);
    b.cyl(0.065, 0.045, 0.06, x + 0.14, 7.04, q, 0x7a4630, 10); b.cyl(0.05, 0.035, 0.06, x + 0.14, 7.1, q, 0x7a4630, 10); b.cyl(0.028, 0.038, 0.06, x + 0.14, 7.16, q, 0x7a4630, 10);
  }
  b.at(x, 0, z, 0, () => b.collide(0.3, 0.3, 0, 0, 3));
}

export function school(b: Builder, x: number, z: number, rot: number) {
  b.at(x, 0, z, rot, () => {
    b.box(28, 0.25, 9, 0, 0, 0, 0xcfc5b4);
    b.box(27, 3.3, 6, 0, 0.2, -1, 0xfdf3d0); b.collide(27, 6, 0, -1, 4); b.occlude(26.8, 5.8, 0, -1, 3.4);
    b.box(27.1, 0.9, 6.1, 0, 0.2, -1, 0xb8443a);
    b.roof(29, 10, 2.4, 25, 0, 3.4, 0, 0xc4552f);
    for (let i = -2; i <= 2; i++) {
      b.box(1.1, 2.1, 0.12, i * 5.2 - 1.6, 0.25, 2.02, 0xb8443a);
      b.box(2.4, 1.2, 0.12, i * 5.2 + 0.7, 1.4, 2.02, 0xffffff); b.box(2.1, 0.95, 0.16, i * 5.2 + 0.7, 1.52, 2.02, GLASS);
      b.box(0.22, 3.2, 0.22, i * 5.2 + 2.5, 0.2, 4.1, 0xffffff);
    }
    b.cyl(0.06, 0.05, 8, 0, 0, 9, 0xe5e8eb, 6); b.box(1.8, 0.55, 0.04, 0.95, 7.4, 9, 0xe5322d); b.box(1.8, 0.55, 0.04, 0.95, 6.85, 9, 0xffffff);
    b.sign('SD NEGERI 01 SUKAMAJU', 8, 0.8, 0, 3.6, 5.1, '#b8443a', '#ffffff');
  });
}

export function halte(b: Builder, x: number, z: number, rot: number, label: string) {
  const BIRU = 0x3a78b5, TUA = 0x2c5f92, KAYU = [0xc98d4e, 0xbd8245, 0xd0965a], miring = 0.127, atap = (v: number) => 2.72 + v * miring; // atap naik ke arah jalan
  b.at(x, 0, z, rot, () => {
    b.box(5.1, 0.1, 2.3, 0, 0, 0, 0xa9a79f); b.box(4.94, 0.06, 2.14, 0, 0.1, 0, 0xc4c4c0);
    for (const q of [-1.24, 0, 1.24]) b.box(0.02, 0.004, 2.14, q, 0.159, 0, 0x99978f);
    // empat tiang dengan pelat kaki dan penyiku
    for (const s of [-1, 1]) {
      for (const v of [-0.8, 0.85]) {
        b.box(0.24, 0.03, 0.24, s * 2.2, 0.16, v, TUA); b.box(0.1, atap(v) - 0.27, 0.1, s * 2.2, 0.16, v, BIRU);
        batang(b, [s * 2.2, 2.2, v], [s * 1.8, atap(v) - 0.13, v], 0.025, TUA);
      }
      b.collide(0.16, 0.16, s * 2.2, 0.85, 2.6);
      b.box(0.08, 0.1, 2.36, s * 2.2, atap(0) - 0.13, 0, TUA, [-Math.atan(miring), 0, 0]);
    }
    for (const v of [-0.8, 0, 0.85]) b.box(5, 0.07, 0.06, 0, atap(v) - 0.1, v, TUA);
    // atap seng bergelombang
    const n = 104, W = 5.3, titik = Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(-W / 2 + (i / n) * W, 0.022 * Math.sin((i / 4) * Math.PI * 2)));
    const bentuk = new THREE.Shape([...titik, ...titik.map((p) => new THREE.Vector2(p.x, p.y - 0.018)).reverse()]);
    b.add(new THREE.ExtrudeGeometry(bentuk, { depth: 2.5, bevelEnabled: false }).translate(0, 0, -1.25), BIRU, 0, atap(0), 0, [-Math.atan(miring), 0, 0]);
    b.box(5.34, 0.17, 0.04, 0, atap(1.25) - 0.15, 1.26, TUA);
    // papan nama berbingkai, dijepit dua pelat ke lisplang; terbaca dari jalan dan dari dalam
    b.box(3.72, 0.6, 0.05, 0, 2.12, 1.26, TUA);
    for (const s of [-1, 1]) for (const v of [1.225, 1.295]) b.box(0.07, 0.22, 0.015, s * 1.3, 2.66, v, 0x6f747b);
    b.sign(label, 3.6, 0.5, 0, 2.42, 1.29, '#ffffff', '#1d5fa8'); b.sign(label, 3.6, 0.5, 0, 2.42, 1.23, '#ffffff', '#1d5fa8', Math.PI);
    // bangku bilah kayu dengan sandaran
    for (let i = 0; i < 4; i++) b.box(4.1, 0.045, 0.1, 0, 0.58, -0.68 + i * 0.12, KAYU[i % 3]);
    for (let i = 0; i < 3; i++) b.box(4.3, 0.11, 0.035, 0, 0.8 + i * 0.16, -0.73, KAYU[(i + 1) % 3]);
    for (const q of [-1.7, 0, 1.7]) { b.box(0.06, 0.42, 0.06, q, 0.16, -0.32, TUA); b.box(0.06, 1.1, 0.06, q, 0.16, -0.78, TUA); b.box(0.05, 0.05, 0.5, q, 0.53, -0.52, TUA); }
    tempatDuduk(b, 4.2, 0.62, 0, -0.55, 0.625, { sandar: true, depan: 0.28, h: 1.2 }); b.collide(4.4, 0.04, 0, -0.92, 1.2);
  });
}

export function building(b: Builder, x: number, z: number, w: number, h: number, d: number, color: number, seed: number) {
  const r = rng(seed);
  b.at(x, 0, z, 0, () => {
    b.box(w, h, d, 0, 0, 0, color); b.collide(w, d, 0, 0, h); b.occlude(w - 0.2, d - 0.2, 0, 0, h - 0.1);
    b.box(w + 0.5, 0.6, d + 0.5, 0, h, 0, 0xe8e4da); b.box(2.5, 1.8, 2.5, w * 0.2, h, 0, 0xb9bec4);
    for (let y = 2; y < h - 2; y += 3.2) {
      for (let q = -w / 2 + 1.7; q < w / 2 - 1; q += 2.6) for (const s of [-1, 1])
        r() > 0.45 ? b.light(1.6, 1.7, 0.12, q, y, s * (d / 2), 0xffe3a0, 'jendela') : b.box(1.6, 1.7, 0.12, q, y, s * (d / 2), 0x6fa9cc);
      for (let q = -d / 2 + 1.7; q < d / 2 - 1; q += 2.6) for (const s of [-1, 1]) b.box(0.12, 1.7, 1.6, s * (w / 2), y, q, 0x6fa9cc);
    }
  });
}

export function ruko(b: Builder, x: number, z: number, rot: number, name: string, color: number, i: number) {
  b.at(x, 0, z, rot, () => {
    const h = 7 + (i % 3) * 1.4;
    b.box(7, h, 9, 0, 0, 0, color); b.collide(7, 9, 0, 0, h); b.occlude(6.8, 8.8, 0, 0, h - 0.1);
    b.box(7.3, 0.5, 9.3, 0, h, 0, 0xf3ead6);
    if (i % 2) { b.box(5.8, 2.7, 0.1, 0, 0.1, 4.5, 0x9aa7b1); for (let k = 0; k < 6; k++) b.box(5.8, 0.05, 0.14, 0, 0.5 + k * 0.4, 4.52, 0x75828d); }
    else { b.light(5.8, 2.6, 0.1, 0, 0.2, 4.5, 0xfff0c2, 'jendela'); for (let k = 0; k < 6; k++) b.box(0.6, 1 + (k % 3) * 0.3, 0.12, -2.4 + k * 0.95, 0.2, 4.54, [0xe8534f, 0x3f8fd9, 0x58b368][k % 3]); }
    b.box(7, 0.12, 1.6, 0, 3.1, 5.2, [0xe8534f, 0x3f8fd9, 0x58b368, 0xf4a53c][i % 4], [0.16, 0, 0]);
    for (const q of [-1.9, 1.9]) { b.box(1.8, 1.7, 0.1, q, 5, 4.5, 0xffffff); b.light(1.5, 1.4, 0.13, q, 5.15, 4.5, 0xbfe6f7, 'jendela'); }
    b.sign(name, 6, 0.95, 0, 4.05, 4.6, ['#d6332c', '#1d5fa8', '#1f7a50', '#f7d046'][i % 4], i % 4 === 3 ? '#b3261e' : '#ffffff');
  });
}

export function mall(b: Builder, x: number, z: number) {
  b.at(x, 0, z, 0, () => {
    const C = 0xf7e6cf, P = 0xe9698a, T = 0x35a7a5;
    b.box(60, 0.08, 36, 0, 0, 0, 0xf1ece0);
    for (let i = -14; i <= 14; i++) for (let j = -8; j <= 8; j++) if ((i + j) % 2 === 0) b.box(2, 0.02, 2, i * 2, 0.075, j * 2, 0xe0c9a8);
    const wall = (w: number, d: number, px: number, pz: number) => { b.box(w, 9, d, px, 0, pz, C); b.collide(w, d, px, pz, 9); b.occlude(w - 0.2, d - 0.2, px, pz, 8.9); };
    wall(60, 0.6, 0, -18); wall(0.6, 36, -30, 0); wall(0.6, 36, 30, 0);
    wall(23, 0.6, -18.5, 18); wall(23, 0.6, 18.5, 18);
    b.box(14, 3.6, 0.6, 0, 5.4, 18, T);
    b.box(60.8, 7, 36.8, 0, 9, 0, C); b.occlude(60.6, 36.6, 0, 0, 15.9, 9.1);
    b.box(61, 0.8, 37, 0, 9, 0, P); b.box(61.4, 0.9, 37.4, 0, 16, 0, T);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      b.light(4.2, 5, 0.2, s * (10 + i * 5.3), 1.2, 18.3, 0xbfeaf5, 'jendela');
      b.box(4.4, 3.4, 0.2, s * (10 + i * 5.3), 11, 18.45, [P, T, 0xf4c542, 0x7d77d1][i]);
    }
    b.box(18, 0.7, 6, 0, 5.2, 21, P); b.box(18.3, 0.2, 6.3, 0, 5.9, 21, 0xffffff);
    for (const s of [-1, 1]) { b.cyl(0.45, 0.45, 5.2, s * 7.8, 0, 23, 0xffffff, 12); b.at(s * 7.8, 0, 23, 0, () => b.collide(0.8, 0.8, 0, 0, 5)); }
    b.sign('MALL CERIA', 15, 3.4, 0, 12.7, 18.6, '#e9698a', '#fff7c9');
    // bagian dalam
    for (const p of [-14, 14]) for (const q of [-6, 7]) { b.box(1.1, 9, 1.1, p, 0, q, 0xffffff); b.box(1.3, 0.8, 1.3, p, 0, q, T); b.collide(1.1, 1.1, p, q, 9); }
    for (const p of [-20, -7, 7, 20]) for (const q of [-11, 0, 11]) b.light(5, 0.1, 0.6, p, 8.85, q, 0xffffff, 'lampu');
    b.box(60, 0.1, 36, 0, 8.95, 0, 0xfff9ec);
    // air mancur
    b.cyl(3, 3, 0.7, 0, 0, 0, 0xffffff, 18); b.cyl(2.7, 2.7, 0.05, 0, 0.68, 0, 0x63c9ea, 18); b.cyl(0.35, 0.2, 1.9, 0, 0.6, 0, 0xffffff, 10); b.cyl(0.3, 1.1, 0.35, 0, 2.1, 0, P, 14);
    b.collide(5, 5, 0, 0, 2);
    // toko mainan
    b.box(17, 0.6, 0.4, -19, 4.7, -6, 0xe8433f); b.sign('TOKO MAINAN JAYA', 11, 1.5, -19, 5.8, -5.7, '#e8433f', '#ffe14d');
    b.box(8, 1.05, 1.1, -18, 0.08, -9, 0xf4c542); b.box(8.2, 0.12, 1.3, -18, 1.1, -9, 0xffffff); b.collide(8.2, 1.3, -18, -9, 1.3);
    const c = [0xe8534f, 0x3f8fd9, 0x58b368, 0xf4c542, 0xa86bd6, 0xff8a3c];
    for (let r = 0; r < 4; r++) {
      b.box(17, 0.1, 1.1, -20, 0.7 + r * 1.05, -17, 0xffffff);
      for (let i = 0; i < 17; i++) (i + r) % 3 ? b.box(0.7, 0.6, 0.5, -27.8 + i, 0.8 + r * 1.05, -16.9, c[(i * 5 + r) % 6]) : b.blob(0.32, -27.8 + i, 1.1 + r * 1.05, -16.9, c[(i + r * 2) % 6]);
    }
    b.collide(18, 1.2, -20, -17, 5);
    for (let i = 0; i < 3; i++) { b.box(0.5, 0.18, 0.9, -20 + i * 2, 1.3, -9, c[i]); for (const s of [-1, 1]) for (const q of [-0.3, 0.3]) b.cyl(0.13, 0.13, 0.12, -20 + i * 2 + s * 0.3, 1.23, -9 + q, 0x222222, 9, [0, 0, 1.57]); }
    // ding-dong
    b.sign('DING DONG', 8, 1.4, 20, 5.6, -5.7, '#2b2a63', '#7ef0ff'); b.box(16, 0.5, 0.4, 20, 4.6, -6, 0x7d77d1);
    for (let i = 0; i < 6; i++) b.at(13.5 + i * 2.4, 0, -14, 0, () => {
      b.box(1.2, 1.1, 1.2, 0, 0.08, 0, c[i]); b.box(1.2, 1.3, 0.6, 0, 1.1, -0.3, c[i]); b.light(0.9, 0.75, 0.1, 0, 1.35, 0.02, [0x7ef0ff, 0xff9ad0, 0xb8ff7a][i % 3], 'layar');
      b.box(1.2, 0.35, 0.9, 0, 2.3, -0.15, 0x2b2a63); b.collide(1.2, 1.2, 0, 0, 2.6);
    });
    // stan es krim
    b.at(17, 0, 10, -Math.PI / 2, () => {
      b.box(5, 1.1, 1.2, 0, 0.08, 0, 0xffb3cf); b.box(5.2, 0.12, 1.4, 0, 1.15, 0, 0xffffff); b.collide(5, 1.2, 0, 0, 1.3);
      for (const s of [-1, 1]) b.box(0.12, 2, 0.12, s * 2.4, 1.2, 0, 0xffffff);
      for (let i = 0; i < 6; i++) b.box(0.87, 0.1, 1.8, -2.17 + i * 0.87, 3.1, 0, i % 2 ? 0xffffff : 0xe9698a);
      b.cyl(0.05, 0.3, 0.8, 0, 3.2, 0, 0xe0a254, 9); b.blob(0.42, 0, 4.2, 0, 0xffc7dd);
    });
  });
}

/** Gubuk istirahat petani, dipakai di posisi lokal builder. */
export function gubuk(b: Builder) {
  for (const p of [-1.2, 1.2]) for (const q of [-1, 1]) b.box(0.12, 3, 0.12, p, -0.4, q, DARK);
  b.box(2.7, 0.12, 2.2, 0, 0.6, 0, 0xc2a35a); b.collide(2.6, 2.1, 0, 0, 2.6);
  b.roof(3.6, 3.2, 1.2, 1.6, 0, 2.5, 0, 0xc9a45a);
}
