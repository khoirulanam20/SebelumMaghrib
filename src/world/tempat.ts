import { Builder, rng } from './builder';
import * as L from './layout';
import { rumpun } from './tumbuhan';

// Dua tempat main anak-anak: benteng kayu di bawah beringin, dan markas geng di pos ronda yang terbengkalai.
const PAPAN = [0xa9805a, 0x8f6a47, 0xb98f63, 0x7d5b3d, 0x9a744f];

/** Papan bekas berjajar tegak, tingginya tidak rata. */
function dinding(b: Builder, r: () => number, dari: number, sampai: number, z: number, tinggi: number, bolong?: [number, number]) {
  for (let x = dari; x < sampai - 0.05; ) {
    const w = 0.2 + r() * 0.1, m = x + w / 2; x += w + 0.012;
    if (bolong && m > bolong[0] && m < bolong[1]) continue;
    b.box(w, tinggi + r() * 0.16 - 0.05, 0.035, m, 0.02, z + (r() - 0.5) * 0.02, PAPAN[Math.floor(r() * 5)], [0, 0, (r() - 0.5) * 0.035]);
  }
}
/** Huruf "R" dari goresan pisau, menghadap +z. */
function ukiranR(b: Builder, x: number, y: number, z: number, h: number) {
  const g = (w: number, t: number, dx: number, dy: number, rot = 0) => b.box(w, t, 0.012, x + dx * h, y + dy * h, z, 0xf0d9ae, [0, 0, rot]);
  g(0.045, h, -0.24, 0); g(0.44 * h, 0.045, 0, 0.94); g(0.44 * h, 0.045, 0, 0.46); g(0.045, h * 0.42, 0.24, 0.52); g(0.045, h * 0.56, 0.06, -0.04, 0.62);
}

export function benteng(b: Builder) {
  const t = L.TEMPAT.benteng, r = rng(77);
  b.at(t.x, 0, t.z, t.rot, () => {
    for (const x of [-1.45, 1.45]) for (const z of [-1.1, 1.1]) b.cyl(0.06, 0.05, z > 0 ? 2.15 : 1.85, x, 0, z, 0x6f523a, 7);
    b.box(2.9, 0.08, 2.2, 0, 0.02, 0, 0x8a6844);
    dinding(b, r, -1.45, 1.45, -1.12, 1.35);
    dinding(b, r, -1.45, 1.45, 1.12, 1.05, [-0.42, 0.52]); // pintu di depan
    for (const s of [-1, 1]) b.at(s * 1.47, 0, 0, Math.PI / 2, () => dinding(b, r, -1.1, 1.1, 0, 1.1));
    // palang, atap seng karatan ditindih ban dan batu
    for (const z of [-1.16, 1.16]) b.box(3, 0.07, 0.05, 0, 0.78, z * 0.97, 0x6f523a);
    for (let i = 0; i < 6; i++) b.box(0.56, 0.03, 2.75, -1.42 + i * 0.57, 2 + (i % 2) * 0.02, 0, [0x9aa0a0, 0xa7694a, 0x8d9596, 0xb07a55, 0x9aa0a0, 0x8f5d44][i], [0.12, 0, 0]);
    b.cyl(0.3, 0.3, 0.16, -0.7, 2.13, -0.3, 0x2f2f33, 12); b.blob(0.13, 0.8, 2.22, 0.2, 0x8d8a84, 0.7);
    // bendera sarung di tiang bambu, dan papan nama
    b.cyl(0.03, 0.025, 3.4, 1.6, 0, 1.2, 0xc9a84e, 6); b.box(0.02, 0.5, 0.82, 1.6, 2.8, 0.78, 0xb5402f); b.box(0.024, 0.12, 0.82, 1.6, 2.99, 0.78, 0xf1e3c2);
    b.at(0.98, 0, 1.15, 0, () => b.sign('ANAK KECIL BOLEH', 0.84, 0.2, 0, 1.02, 0.03, '#b98f63', '#4a2f1c'));
    // tiang ukiran: "R" untuk Rangga. Rizky mengira itu kebetulan
    b.box(0.46, 1.35, 0.05, -0.98, 0.02, 1.19, 0x6f4f34); ukiranR(b, -0.98, 0.72, 1.222, 0.34);
    // isinya: peti, tikar, kaleng, gulungan komik
    b.box(0.55, 0.36, 0.4, -0.95, 0.1, -0.75, 0xb98f63); b.box(1.2, 0.02, 0.9, 0.5, 0.1, -0.35, 0xd8b45c); b.cyl(0.09, 0.09, 0.2, -0.95, 0.46, -0.75, 0xc8402f, 10); b.box(0.2, 0.05, 0.28, 0.4, 0.12, -0.4, 0x3a74b8, [0, 0.4, 0]);
    b.collide(2.9, 0.12, 0, -1.12, 1.5); for (const s of [-1, 1]) b.collide(0.12, 2.2, s * 1.47, 0, 1.3); b.collide(1.02, 0.12, -0.95, 1.12, 1.3); b.collide(0.94, 0.12, 0.99, 1.12, 1.3); b.collide(3.4, 2.8, 0, 0, 2.3, 1.9);
  });
  // lingkaran kelereng di tanah depan benteng
  const k = L.PLACES.kelereng; b.at(k.x, 0, k.z, 0, () => {
    b.cyl(1.75, 1.75, 0.02, 0, 0.004, 0, 0xb8946a, 32);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; b.box(0.2, 0.012, 0.03, Math.cos(a) * L.LINGKARAN, 0.02, Math.sin(a) * L.LINGKARAN, 0xefe0bd, [0, -a + Math.PI / 2, 0]); }
  });
}

export function markas(b: Builder) {
  const t = L.TEMPAT.markas, r = rng(31);
  b.prop('pos_ronda', t.x, 0, t.z, t.rot);
  b.at(t.x, 0, t.z, t.rot, () => {
    b.collide(3.2, 2.5, 0, 0, 1.2); b.collide(4, 3.5, 0, 0, 3.4, 2.4);
    // papan lama miring, ditimpa tulisan geng
    b.at(0, 2.42, 1.25, 0, () => { b.box(1.7, 0.42, 0.03, 0, -0.2, -0.02, 0x7d5b3d, [0, 0, -0.09]); b.sign('MARKAS', 1.2, 0.34, 0.02, 0, 0.012, '#7d5b3d', '#f4ecd2'); });
    b.at(2.25, 0, 1.7, -0.25, () => { b.box(0.07, 1.15, 0.07, 0, 0, 0, 0x6f523a); b.box(0.98, 0.52, 0.03, 0, 0.78, 0.04, 0xb98f63, [0, 0, 0.05]); b.sign('SELAIN ANGGOTA', 0.86, 0.2, 0, 1.16, 0.062, '#b98f63', '#a3221a'); b.sign('DILARANG MASUK', 0.86, 0.2, 0, 0.94, 0.062, '#b98f63', '#a3221a'); });
    // di lantainya: radio, komik, dan kotak petasan Dafa
    const y = 0.62;
    b.at(-1.05, y, 0.45, 0.35, () => { b.box(0.5, 0.28, 0.16, 0, 0, 0, 0x33363c); for (const s of [-1, 1]) b.cyl(0.09, 0.09, 0.02, s * 0.15, 0.1, 0.085, 0x8d9296, 12, [Math.PI / 2, 0, 0]); b.box(0.16, 0.06, 0.012, 0, 0.2, 0.085, 0xf4c95a); b.box(0.36, 0.03, 0.03, 0, 0.32, 0, 0x22242a); b.cyl(0.006, 0.006, 0.5, 0.22, 0.28, -0.03, 0xc3c8cc, 5, [0, 0, -0.45]); });
    for (let i = 0; i < 9; i++) b.box(0.2, 0.022, 0.28, 0.1 + (i % 3) * 0.02 - (i > 5 ? 0.35 : 0), y + (i % 6) * 0.024, 0.62 + (i > 5 ? 0.1 : 0), [0xc8402f, 0x3a74b8, 0xf0bd45, 0x4fa362, 0xe98a3c, 0x7a4fa3][i % 6], [0, (r() - 0.5) * 0.7, 0]);
    b.at(1.02, y, 0.4, -0.3, () => { b.box(0.46, 0.26, 0.34, 0, 0, 0, 0xa9805a); b.box(0.36, 0.14, 0.012, 0, 0.06, 0.176, 0xc8402f); for (let i = 0; i < 7; i++) b.cyl(0.02, 0.02, 0.2, -0.15 + i * 0.05, 0.2, (i % 2) * 0.08 - 0.04, 0xd83a2c, 6, [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.4]); });
    // bangku ban, ember berkarat, seng sandar
    for (const [x, z] of [[-2.5, 1.9], [-1.9, 2.5]]) { b.cyl(0.36, 0.36, 0.2, x, 0, z, 0x2a2b2f, 14); b.cyl(0.36, 0.36, 0.2, x, 0.2, z, 0x33353a, 14); b.collide(0.62, 0.62, x, z, 0.45); }
    b.box(1.3, 1.5, 0.03, -2.35, 0, -0.9, 0xa7694a, [0, 1.35, 0.16]); b.cyl(0.17, 0.2, 0.34, 2.4, 0, -0.6, 0x8f5d44, 10);
  });
  // rumput liar: tempat ini tidak pernah disapu
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 2.7 + r() * 2.4, p = L.diTapak(t, Math.cos(a) * d, Math.sin(a) * d * 0.95 - 0.5); if (L.tepiJalan(p.x, p.z) > 0.6 && L.keTapak(t, p.x, p.z).v < 2) rumpun(b, p.x, p.z, i, 0.9 + r() * 0.5); }
}
