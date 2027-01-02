import * as THREE from 'three';
import { tempatDuduk } from './benda';
import { Builder } from './builder';
import { batang } from './pusat';
import { catatLampu } from '../render/sorotLampu';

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

/** Lampu jalan di lengan besi yang dipasang ke tiang listrik di (x, z). `dx`, `dz` = arah ke jalannya. */
export function lampuTiang(b: Builder, x: number, z: number, dx: number, dz: number) {
  const X = (d: number) => x + dx * d, Z = (d: number) => z + dz * d, BESI = 0x565b61;
  batang(b, [X(0.08), 5.35, Z(0.08)], [X(1.5), 5.85, Z(1.5)], 0.03, BESI, 6); batang(b, [X(0.1), 5.75, Z(0.1)], [X(0.8), 5.6, Z(0.8)], 0.018, BESI, 5);
  b.cyl(0.24, 0.07, 0.16, X(1.5), 5.74, Z(1.5), 0x3f7f6a, 12); b.add(new THREE.SphereGeometry(0.12, 10, 7), 0xffe2a8, X(1.5), 5.72, Z(1.5), undefined, undefined, 'jalan'); catatLampu(X(1.5), 5.7, Z(1.5), 5.4);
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
  b.at(x, 0, z, rot, () => b.pakai('besi', () => {
    b.pakai('semen', () => { b.box(5.1, 0.1, 2.3, 0, 0, 0, 0xa9a79f); b.box(4.94, 0.06, 2.14, 0, 0.1, 0, 0xc4c4c0);
    for (const q of [-1.24, 0, 1.24]) b.box(0.02, 0.004, 2.14, q, 0.159, 0, 0x99978f); });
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
    b.sign(label, 3.6, 0.5, 0, 2.42, 1.29, '#ffffff', '#1d5fa8', 0, true); b.sign(label, 3.6, 0.5, 0, 2.42, 1.23, '#ffffff', '#1d5fa8', Math.PI, true);
    // bangku bilah kayu dengan sandaran
    b.pakai('kayu', () => {
    for (let i = 0; i < 4; i++) b.box(4.1, 0.045, 0.1, 0, 0.58, -0.68 + i * 0.12, KAYU[i % 3]);
    for (let i = 0; i < 3; i++) b.box(4.3, 0.11, 0.035, 0, 0.8 + i * 0.16, -0.73, KAYU[(i + 1) % 3]);
    });
    for (const q of [-1.7, 0, 1.7]) { b.box(0.06, 0.42, 0.06, q, 0.16, -0.32, TUA); b.box(0.06, 1.1, 0.06, q, 0.16, -0.78, TUA); b.box(0.05, 0.05, 0.5, q, 0.53, -0.52, TUA); }
    // lampu neon di bawah atap
    b.box(1.3, 0.05, 0.1, 0, atap(0) - 0.19, 0, 0xe9e6dc); b.add(new THREE.CylinderGeometry(0.026, 0.026, 1.16, 8).rotateZ(Math.PI / 2), 0xfff0c8, 0, atap(0) - 0.215, 0, undefined, undefined, 'jalan'); { const q = b.letak(0, 0.7); catatLampu(q.x, 2.4, q.z, 3.8, { kerucut: false }); }
    tempatDuduk(b, 4.2, 0.62, 0, -0.55, 0.625, { sandar: true, depan: 0.28, h: 1.2 }); b.collide(4.4, 0.04, 0, -0.92, 1.2);
  }));
}

/** Gubuk istirahat petani, dipakai di posisi lokal builder. */
export function gubuk(b: Builder) {
  for (const p of [-1.2, 1.2]) for (const q of [-1, 1]) b.box(0.12, 3, 0.12, p, -0.4, q, DARK);
  b.box(2.7, 0.12, 2.2, 0, 0.6, 0, 0xc2a35a); b.collide(2.6, 2.1, 0, 0, 2.6);
  b.roof(3.6, 3.2, 1.2, 1.6, 0, 2.5, 0, 0xc9a45a);
}
