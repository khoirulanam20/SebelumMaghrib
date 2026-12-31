import * as THREE from 'three';
import { tempatDuduk } from './benda';
import type { Builder } from './builder';
import { HOUSES, diTapak } from './layout';
import { batang } from './pusat';

const BAMBU = [0xb8a068, 0xa58d57, 0xc4ae78, 0x96804c], KARUNG = [0xd8cbab, 0xc9b98f, 0xe2d8bd], TALI = 0x5a6f8f;
/** Bangku pangkalan: tengahnya, panjangnya, dan tinggi dudukannya. Duduknya menghadap jalan. */
export const BANGKU = { x: -5.1, z: 8.28, w: 2.7, tinggi: 0.46 };

/** Pangkalan ojek: bangku bambu, atap terpal, dan papan. Motornya berdiri di depannya (`LETAK.mangkal`), jadi sisi jalannya terbuka. */
export function pangkalan(b: Builder) {
  const B = BANGKU, bilah = (i: number) => BAMBU[(i * 3 + 1) % 4];
  b.at(B.x, 0, B.z, Math.PI, () => { // +v ke arah jalan
    for (const u of [-1.2, 0, 1.2]) { for (const v of [-0.17, 0.17]) b.cyl(0.032, 0.03, 0.42, u, 0, v, BAMBU[3], 7); batang(b, [u, 0.16, -0.2], [u, 0.16, 0.2], 0.018, BAMBU[1], 6); }
    for (const v of [-0.19, 0.19]) batang(b, [-B.w / 2, 0.41, v], [B.w / 2, 0.41, v], 0.026, BAMBU[2], 7);
    for (let i = 0; i < 18; i++) b.box(0.135, 0.022, 0.46, -B.w / 2 + 0.075 + i * 0.15, 0.438, 0, bilah(i));
    for (const u of [-1.28, 1.28]) batang(b, [u, 0.4, -0.24], [u, 0.92, -0.34], 0.024, BAMBU[1], 7); for (const y of [0.68, 0.88]) batang(b, [-1.36, y, -0.26 - (y - 0.4) * 0.16], [1.36, y, -0.26 - (y - 0.4) * 0.16], 0.022, BAMBU[2], 7);
    tempatDuduk(b, B.w, 0.46, 0, 0, B.tinggi, { sandar: true, depan: 0.2 }); b.collide(B.w, 0.1, 0, -0.32, 0.95);
    // empat tiang bambu dan terpal biru yang melendut
    const tiang: [number, number, number][] = [[-1.75, -0.72, 2.05], [1.75, -0.72, 2.05], [-1.75, 0.75, 2.42], [1.75, 0.75, 2.42]];
    for (const [u, v, h] of tiang) { batang(b, [u, 0, v], [u * 1.01, h + 0.12, v], 0.036, BAMBU[0], 8); b.collide(0.12, 0.12, u, v, h); b.cyl(0.044, 0.044, 0.05, u, h - 0.04, v, 0x4a4038, 8); }
    for (const v of [-0.72, 0.75]) { const h = v < 0 ? 2.03 : 2.4; batang(b, [-1.95, h, v], [1.95, h, v], 0.026, BAMBU[2], 7); } for (const u of [-1.75, 1.75]) batang(b, [u, 1.98, -0.95], [u, 2.47, 1.0], 0.024, BAMBU[1], 7);
    const T = new THREE.PlaneGeometry(4.1, 2.15, 16, 8).rotateX(-Math.PI / 2), p = T.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.25 * z - 0.09 * (1 - (x / 2.05) ** 2) * (1 - (z / 1.08) ** 2) + 0.015 * Math.sin(x * 5 + z * 3)); } T.computeVertexNormals();
    b.add(T, 0x3f6fa8, 0, 2.27, 0.02); const bawah = T.clone(); bawah.index!.array.reverse(); bawah.computeVertexNormals(); b.add(bawah, 0x35608f, 0, 2.262, 0.02);
    for (const [u, v] of [[-1.9, 1.05], [1.9, 1.05], [-1.9, -1], [1.9, -1]]) batang(b, [u, 2.27 + v * 0.25, v], [u * 0.92, 2.2 + v * 0.25, v * 0.74], 0.006, 0xe8e2d0, 4);
    // papan yang digantung di palang depan
    b.box(1.02, 0.36, 0.03, -1.02, 2.0, 0.79, 0x6b4a2c); b.sign('OJEK', 0.96, 0.31, -1.02, 2.18, 0.81, '#f2d25a', '#7a2a1e'); b.sign('OJEK', 0.96, 0.31, -1.02, 2.18, 0.77, '#f2d25a', '#7a2a1e', Math.PI);
    // helm penumpang, termos, dan dua gelas kopi
    b.add(new THREE.SphereGeometry(0.13, 14, 8, 0, 6.3, 0, 1.75), 0xb33a2e, 0.16, 0.5, -0.05); b.cyl(0.055, 0.05, 0.24, 0.02, 0.46, -0.16, 0x3f8a6a, 12); b.cyl(0.03, 0.03, 0.05, 0.02, 0.7, -0.16, 0xe8e2d0, 10);
    for (const u of [-0.1, -0.22]) { b.cyl(0.026, 0.03, 0.075, u, 0.46, 0.02, 0xd6e4e6, 10); b.cyl(0.024, 0.024, 0.004, u, 0.53, 0.02, 0x3a2418, 10); }
    b.box(0.3, 0.03, 0.22, 1, 0.0, 0.08, 0x7a5a3a, [0, 0.2, 0]); // papan kecil alas kaleng uangnya
  });
  samaran(b);
}

/** Di sekitar jemuran Warga 16: dua kain di kedua ujung tempat Mas Yanto berdiri, setumpuk karung, dan gedek bambu. Dua yang terakhir hanya berisi ayam. */
function samaran(b: Builder) {
  const h = HOUSES[16], ujung = [diTapak(h, -4.27, 1.15), diTapak(h, -4.42, -2.85)];
  for (const [i, q] of ujung.entries()) b.at(q.x, 0, q.z, h.rot, () => { // sampiran bambu berkain, dari dekat dinding sampai tiang jemuran
    for (const u of [-0.72, 0.72]) batang(b, [u, 0, 0], [u, 1.72, 0], 0.026, BAMBU[1], 7); batang(b, [-0.8, 1.68, 0], [0.8, 1.68, 0], 0.022, BAMBU[2], 7);
    const w = [0x8a4a3a, 0x4a6f5a][i], g = new THREE.BoxGeometry(1.36, 1.42, 0.02, 14, 6, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) + 0.03 * Math.sin(p.getX(k) * 13 + p.getY(k)) * (0.75 - p.getY(k))); g.computeVertexNormals();
    b.add(g, w, 0, 0.98, 0); for (const y of [0.42, 0.52, 1.5]) b.box(1.37, 0.03, 0.075, 0, y, 0, 0xd9b56a); b.collide(1.5, 0.12, 0, 0, 1.7);
  });
  b.at(-36.8, 0, -22.6, 0.4, () => {
    const karung = (u: number, y: number, v: number, r: number, i: number) => { b.add(new THREE.SphereGeometry(0.5, 12, 8), KARUNG[i % 3], u, y + 0.19, v, [0, r, 0], [0.86, 0.4, 0.56]); b.add(new THREE.ConeGeometry(0.07, 0.16, 7), KARUNG[(i + 1) % 3], u + Math.cos(r) * 0.44, y + 0.2, v - Math.sin(r) * 0.44, [0, r, -1.4]); b.cyl(0.05, 0.05, 0.03, u + Math.cos(r) * 0.4, y + 0.18, v - Math.sin(r) * 0.4, TALI, 7, [0, r, -1.4]); };
    karung(-0.42, 0, 0, 0.1, 0); karung(0.45, 0, 0.06, -0.15, 1); karung(0.02, 0, -0.5, 0.3, 2); karung(-0.2, 0.35, -0.1, 0.5, 1); karung(0.38, 0.34, -0.2, -0.3, 0); karung(0.06, 0.68, -0.16, 0.15, 2); b.collide(1.7, 1.1, 0, -0.18, 1.1);
  });
  b.at(-28.2, 0, -20.4, 0.12, () => {
    for (const u of [-0.95, 0, 0.95]) batang(b, [u, 0, 0.03], [u, 1.42, 0.03], 0.03, BAMBU[3], 7); for (const y of [0.3, 0.8, 1.3]) batang(b, [-1.05, y, 0.045], [1.05, y, 0.045], 0.02, BAMBU[1], 6);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) b.box(0.148, 0.186, 0.012, -0.97 + i * 0.149, 0.06 + j * 0.187, (i + j) % 2 ? 0 : 0.006, [0xcdb67c, 0xbda368][(i + j) % 2]); b.collide(2.1, 0.12, 0, 0, 1.4);
  });
}
