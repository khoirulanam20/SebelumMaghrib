import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { Villager } from '../actors/villager';
import { kembarParkir, kendaraanParkir } from '../actors/vehicles';
import type { Look, Pose } from '../actors/character';
import type { GAYA } from '../actors/sepeda';
import { barang } from './barang';
import { kainBendera } from './bendera';
import { Builder, rng, toon } from './builder';
import * as L from './layout';
import { teduhTeras } from './gang';
import { tiangKamera } from './collision';
import { Gedung, batang } from './pusat';
import { catRumah } from './ragam';
import { banana, bush, palm, tree } from './tumbuhan';
import { catatLampu } from '../render/sorotLampu';

/**
 * Pasar kecamatan di timur sawah: gerbang, empat los beratap seng, deretan kios, lapak tikar, ding dong, dan ruko di seberang jalan.
 * Letak yang dipakai cerita (toko mainan, ding dong, es krim, halte) ada di PLACES di layout.ts.
 */
type V3 = [number, number, number];
const W = (h: number): V3 => new THREE.Color(h).toArray() as V3;
const G = (b: Builder, x: number, z: number, rot: number) => new Gedung(b, { x, z, rot, w: 1, d: 1 });
const TERPAL = { biru: 0x2f6aa8, jingga: 0xd9762e, hijau: 0x3f7f55, merah: 0xb8443a, kuning: 0xd9a93a };
type Terpal = keyof typeof TERPAL;
const P = L.PASAR;
/** Yang diparkir di depan pasar dan boleh dinaiki. Dibuat di actors/player.ts, dan urutannya tersimpan di kaleng: tambahkan hanya di belakang. */
export const PARKIRAN: ({ x: number; z: number; yaw: number } & ({ jenis: 'becak'; ragam: number } | { jenis: 'motor'; warna: number } | { jenis: 'sepeda'; gaya: keyof typeof GAYA }))[] = [
  ...([[249.4, 0.12], [251.9, -0.06], [254.5, 0.1]] as const).map(([x, yaw], ragam) => ({ jenis: 'becak' as const, x, z: -8.6, yaw, ragam })),
  ...([[280.4, 0.35, 0x2d5fb5], [281.7, 0.3, 0xa83028], [283, 0.28, 0x2d5fb5], [284.3, 0.4, 0xa83028]] as const).map(([x, yaw, warna]) => ({ jenis: 'motor' as const, x, z: -9.2, yaw, warna })),
  ...(['jengki', 'miniTosca', 'bmxBiru', 'gunungKuning'] as const).map((gaya, i) => ({ jenis: 'sepeda' as const, x: 271 + i * 0.95, z: -9.4, yaw: 0.35 + (i % 2) * 0.1, gaya })),
];

const halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Bobot tanah terinjak dan tanah becek di sebuah titik, untuk warna tanah di world.ts. */
export function tanahPasar(x: number, z: number, goyah: number) {
  let tanah = 1 - halus(-0.5, 3.5, Math.min(L.tepiPasar(x, z), Math.max(Math.abs(x - P.x) - 38, Math.abs(z + 7) - 5)) + goyah * 3);
  // halaman ruko di seberang jalan dan halaman rumah warga
  tanah = Math.max(tanah, 1 - halus(-0.5, 1.8, Math.max(Math.abs(x - 261) - 30, Math.abs(z - 9.5) - 7.5) + goyah * 2));
  for (const h of L.RUMAH_PASAR) { const q = L.diTapak(h, 0, 2); tanah = Math.max(tanah, 1 - halus(5.4, 7.8, Math.hypot(x - q.x, z - q.z) - goyah * 2)); }
  // becek di lorong los ikan dan sayur, tempat air cucian mengalir
  let becek = 0; for (const [bx, bz, r] of [[246, -30.6, 4], [236, -30.4, 3], [285, -31.6, 4.4], [268, -19, 2.6], [252, -43.6, 3], [257, -12, 2.4]]) becek = Math.max(becek, 1 - halus(r * 0.45, r, Math.hypot(x - bx, (z - bz) * 2.2) + goyah * 1.6));
  return { tanah, becek: becek * 0.62 };
}

// ---------- papan nama ----------
/** Semua papan pasar digambar di satu atlas supaya cukup satu perintah gambar. */
interface Papan { teks: string; w: number; h: number; bg: string; fg: string; m: THREE.Matrix4 }
let daftarPapan: Papan[] = [];
function papan(b: Builder, teks: string, w: number, h: number, x: number, y: number, z: number, bg: string, fg: string, rot = 0) {
  daftarPapan.push({ teks, w, h, bg, fg, m: (b as unknown as { m: THREE.Matrix4 }).m.clone().multiply(new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z)) });
}
function pasangPapan(scene: THREE.Scene) {
  const N = 2048, M = 2048, c = document.createElement('canvas'); c.width = N; c.height = M; const g = c.getContext('2d', KANVAS)!, r = rng(19);
  const kunci = (p: Papan) => `${p.teks}|${p.bg}|${(p.w / p.h).toFixed(1)}`, letak = new Map<string, number[]>(), pos: number[] = [], nor: number[] = [], uv: number[] = []; let x = 0, y = 0, baris = 0;
  for (const p of [...daftarPapan].sort((a, b) => b.h - a.h)) {
    const k = kunci(p); if (letak.has(k)) continue;
    const h = p.h > 0.9 ? 150 : p.h > 0.35 ? 100 : 56, w = Math.min(N, Math.round((h * p.w) / p.h)); if (x + w > N) { x = 0; y += baris + 2; baris = 0; }
    baris = Math.max(baris, h); letak.set(k, [x, y, w, h]); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = p.bg; g.fillRect(x, y, w, h);
    if (h > 60) { g.strokeStyle = p.fg; g.lineWidth = h * 0.035; g.strokeRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h * 0.88); }
    let s = h * 0.66; do g.font = `800 ${s}px "Baloo 2", sans-serif`; while (g.measureText(p.teks).width > w - h * 0.3 && --s > 8);
    g.fillStyle = p.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.teks, x + w / 2, y + h * 0.55);
    // cat pudar dan lelehan karat
    for (let i = 0; i < w / 9; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '226,214,190' : '112,72,44'},${0.05 + r() * 0.16})`; g.fillRect(x + r() * w, y + (r() < 0.5 ? 0 : r() * h), 1 + r() * 5, h * (0.1 + r() * 0.5)); }
    g.restore(); x += w + 2;
  }
  const v = new THREE.Vector3();
  for (const p of daftarPapan) {
    const [a, d, w, h] = letak.get(kunci(p))!, n = new THREE.Vector3(0, 0, 1).transformDirection(p.m);
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { v.set((i - 0.5) * p.w, (j - 0.5) * p.h, 0).applyMatrix4(p.m); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((a + 0.5 + i * (w - 1)) / N, 1 - (d + 0.5 + (1 - j) * (h - 1)) / M); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, toon({ map: t })); mesh.receiveShadow = true; mesh.name = 'papan pasar'; scene.add(mesh); daftarPapan = [];
}

// ---------- atap dan kain ----------
/** Lembaran seng bergelombang dari tepi bawah (z0, y0) ke tepi atas (z1, y1), selebar `w` ke arah x. Terlihat dari atas dan bawah. */
function seng(b: Builder, w: number, x: number, z0: number, y0: number, z1: number, y1: number, cat: V3 = [1, 1, 1], geser = 0) {
  const M = (b as unknown as { m: THREE.Matrix4 }).m, n = Math.round(w / 0.13), pos: number[] = [], uv: number[] = [], len = Math.hypot(z1 - z0, y1 - y0), ny = Math.abs(z1 - z0) / len, nz = ((y0 - y1) / len) * Math.sign(z1 - z0), nor: number[] = [], col: number[] = [];
  const sudut = (i: number) => (i % 4 === 1 ? 1 : i % 4 === 3 ? -1 : 0);
  for (let i = 0; i < n; i++) {
    const xa = x - w / 2 + (i / n) * w, xb = xa + w / n, a = sudut(i), c = sudut(i + 1), titik: [number, number, number, number][] = [[xa, 0, a, i], [xb, 0, c, i + 1], [xb, 1, c, i + 1], [xa, 1, a, i]]; 
    for (const balik of [false, true]) for (const k of balik ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      const [px, t, g, q] = titik[k], y = y0 + (y1 - y0) * t + g * 0.024 - (balik ? 0.012 : 0), arah = Math.cos((q * Math.PI) / 2) * -0.55, s = balik ? -1 : 1;
      pos.push(px, y, z0 + (z1 - z0) * t); nor.push(arah * s, ny * s, nz * s); uv.push((px + geser) / 3.4, (t * len + geser) / 3.4); const gelap = balik ? 0.55 : 1; col.push(cat[0] * gelap, cat[1] * gelap, cat[2] * gelap);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // arah muka mengikuti arah z, jadi dibalik kalau tepi atasnya di belakang
  if (z1 > z0) for (const k of ['position', 'normal', 'uv', 'color']) { const at = g.attributes[k] as THREE.BufferAttribute, s = at.itemSize, d = at.array as Float32Array; for (let i = 0; i < at.count; i += 3) for (let q = 0; q < s; q++) { const o = (i + 1) * s + q, p = (i + 2) * s + q; [d[o], d[p]] = [d[p], d[o]]; } }
  g.applyMatrix4(M); const e = new THREE.Vector3(x, 0, (z0 + z1) / 2).applyMatrix4(M); b.shape(g, 'seng', e.x, e.z);
}
/** Terpal yang melendut di antara empat ikatan. Tepi depan di (z0, y0), belakang di (z1, y1). */
function terpal(b: Builder, w: number, x: number, z0: number, y0: number, z1: number, y1: number, warna: Terpal, belang = false) {
  const nx = belang ? 10 : 5, nz = 4, y = (u: number, t: number) => y0 + (y1 - y0) * t - 0.2 * (4 * t * (1 - t)) * (0.45 + 0.55 * Math.abs(Math.sin(u * Math.PI * 2))) - 0.05 * Math.sin(u * Math.PI * 4) ** 2 * (1 - t);
  // terpal polos: satu lajur sempit di tengah menjadi jahitan sambungan dan baris depan menjadi kelim, dengan petak lebih sedikit dari sebelumnya.
  // Terpal belang tidak diubah, karena garis warna tambahan menahan peringanan bentuknya dari jauh
  const e = 0.04 / w, us = belang ? Array.from({ length: nx + 1 }, (_, i) => i / nx) : [0, 1 / 4, 1 / 2 - e / 2, 1 / 2 + e / 2, 3 / 4, 1], ts = belang ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.07 / Math.abs(z1 - z0), 1 / 3, 2 / 3, 1];
  const pos: number[][] = [[], [], []];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const p = (a: number, c: number, d = 0): V3 => [x - w / 2 + us[a] * w, y(us[a], ts[c]) - d, z0 + (z1 - z0) * ts[c]], [A, B, C, D] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], ke = pos[belang ? i % 2 : j === 0 || i === 2 ? 2 : 0], d = (v: V3): V3 => [v[0], v[1] - 0.012, v[2]];
    if (z1 < z0) ke.push(...A, ...B, ...C, ...A, ...C, ...D, ...d(A), ...d(C), ...d(B), ...d(A), ...d(D), ...d(C)); else ke.push(...A, ...C, ...B, ...A, ...D, ...C, ...d(A), ...d(B), ...d(C), ...d(A), ...d(C), ...d(D));
  }
  // terpal lama: warnanya pudar tidak rata dan bernoda
  b.pakai('semen', () => pos.forEach((q, i) => { if (!q.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); b.add(g, i === 2 ? new THREE.Color(TERPAL[warna]).multiplyScalar(0.62).getHex() : i ? 0xece4d0 : TERPAL[warna]); }));
}
const bohlam = (b: Builder, x: number, y: number, z: number) => { b.box(0.012, 0.4, 0.012, x, y, z, 0x33373c); b.cyl(0.03, 0.03, 0.07, x, y - 0.05, z, 0x33373c, 6); b.add(new THREE.SphereGeometry(0.06, 8, 6), 0xffdf9a, x, y - 0.1, z, undefined, undefined, 'jalan'); };

// ---------- los ----------
type Isi = 'sayur' | 'buah' | 'bumbu' | 'ikan' | 'jajan' | 'sembako' | 'baju' | 'plastik' | 'sandal' | 'kosong';
const DAGANG: Record<Isi, string[]> = {
  sayur: ['sayur', 'tomat', 'kol', 'wortel', 'terong', 'jagung', 'kentang', 'sayur'], buah: ['jeruk', 'mangga', 'apel', 'salak', 'semangka', 'pepaya'], bumbu: ['cabai', 'bawang', 'bawang_putih', 'cabai', 'tomat', 'kentang'],
  ikan: ['ikan', 'udang', 'ikan', 'ayam', 'tahu', 'tempe'], jajan: ['kue', 'toples', 'kerupuk', 'kue', 'telur'], sembako: ['toples', 'telur', 'kerupuk', 'bawang_putih'], baju: ['kain', 'kain'], plastik: ['baskom', 'ember', 'panci'], sandal: ['sandal', 'sandal'], kosong: [],
};
const HARGA: Partial<Record<Isi, string[]>> = { sayur: ['500/ikat', '1.500/kg'], buah: ['4.000/kg', '3 = 2.000'], bumbu: ['1.000/ons'], ikan: ['9.000/kg'], jajan: ['@100', '3 = 500'], sembako: ['2.700/kg'], baju: ['OBRAL 10.000'], plastik: ['Serba 5.000'], sandal: ['7.500'] };
/** Satu lapak selebar `w` menghadap `arah` z: meja, barang, dan label harganya. Dipanggil di dalam `b.at` los `g`. */
function lapak(b: Builder, g: Gedung, u: number, v: number, w: number, arah: 1 | -1, isi: Isi, r: () => number) {
  if (isi === 'kosong') return;
  const rot = arah > 0 ? 0 : Math.PI, list = DAGANG[isi], n = isi === 'baju' || isi === 'plastik' || isi === 'sandal' ? 2 : 3, cat: V3 = [0.75 + r() * 0.3, 0.72 + r() * 0.25, 0.68 + r() * 0.25];
  g.kotak('kayu', w, 0.06, 1.05, u, 0.72, v, cat, 1.4); g.kotak('kayu', w - 0.1, 0.52, 0.04, u, 0.2, v + arah * 0.46, [cat[0] * 0.75, cat[1] * 0.72, cat[2] * 0.7], 1.1);
  b.at(u, 0, v, 0, () => {
    b.pakai('kayu', () => { for (const s of [-1, 1]) for (const q of [-0.42, 0.42]) b.box(0.07, 0.72, 0.07, s * (w / 2 - 0.08), 0, q, 0x6b4a2e); });
    b.at(0, 0, 0, rot, () => {
      const mulai = Math.floor(r() * list.length);
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; barang(b, list[(mulai + i) % list.length], x, 0.78, (r() - 0.5) * 0.12, (r() - 0.5) * 0.14); }
      const h = HARGA[isi]; if (h) for (let i = 0; i < (r() < 0.5 ? 1 : 2); i++) { const x = (i ? 0.33 : -0.3) * w; b.box(0.012, 0.3, 0.012, x, 0.78, 0.42, 0x8a5a35); papan(b, h[Math.floor(r() * h.length)], 0.34, 0.17, x, 1.13, 0.43, '#f2e6c4', '#7a241c'); }
      // yang tidak muat di meja digelar di depannya
      const lantai = { sayur: 'keranjang', buah: 'kelapa', bumbu: 'karung', sembako: 'beras', plastik: 'ember' }[isi as string]; if (lantai && r() < 0.55) barang(b, lantai, (r() - 0.5) * w * 0.5, 0, 0.95, r() * 0.6, 0.85);
    });
  });
}
/** Los: atap seng pelana di atas tiang kayu, meja di kedua sisi panjangnya, pedagang di tengah. */
function los(b: Builder, x: number, z: number, w: number, d: number, isi: { depan: Isi[]; belakang: Isi[] }, nama: string, seed: number) {
  const g = G(b, x, z, 0), r = rng(seed), n = isi.depan.length, bay = w / n, H = 2.62, tinggi = 1.15, cat: V3 = [[1, 1, 1], [0.95, 0.88, 0.82], [0.86, 0.95, 0.98], [1, 0.92, 0.84]][seed % 4] as V3;
  g.kotak('semen', w + 0.3, 0.05, d - 0.4, 0, 0, 0, [0.9, 0.87, 0.82], 2.4); L.catatLantai({ x, z, rot: 0 }, w + 0.3, d - 0.4, 0.05, 'beton');
  b.at(x, 0, z, 0, () => {
    // atap dibagi per lembar 5 m yang tidak persis rata
    const lembar = Math.round(w / 5.2), lw = w / lembar;
    for (let i = 0; i < lembar; i++) { const px = -w / 2 + (i + 0.5) * lw, o = (r() - 0.5) * 0.05, k = 0.86 + r() * 0.2, c: V3 = [cat[0] * k, cat[1] * k, cat[2] * k]; for (const s of [-1, 1]) seng(b, lw + 0.25, px, s * (d / 2 + 0.75), H - 0.18 + o, 0, H + tinggi + o, c, r() * 9); }
    b.pakai('kayu', () => b.roof(w, d + 1.3, tinggi + 0.1, w, 0, H - 0.24, 0, 0x54432f)); // bayangan dan sisi dalam atap
    b.pakai('seng', () => { for (let i = 0; i < lembar * 2; i++) b.box(w / lembar / 2 + 0.02, 0.05, 0.4, -w / 2 + (i + 0.5) * (lw / 2), H + tinggi - 0.01, 0, 0x7d8a92); });
    b.pakai('kayu', () => {
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const px = -w / 2 + 0.12 + (i / n) * (w - 0.24); b.box(0.13, H, 0.13, px, 0, s * (d / 2 - 0.15), 0x6f4d30); b.pakai('semen', () => b.box(0.24, 0.22, 0.24, px, 0, s * (d / 2 - 0.15), 0x9b978c)); tiangKamera.push({ ...b.letak(px, s * (d / 2 - 0.15)), r: 0.065, h: H }); }
    for (const s of [-1, 1]) b.box(w, 0.13, 0.11, 0, H - 0.18, s * (d / 2 - 0.15), 0x6b4a2e);
    for (let i = 0; i <= n; i += 2) b.box(0.1, 0.12, d - 0.2, -w / 2 + 0.12 + (i / n) * (w - 0.24), H - 0.2, 0, 0x6b4a2e);
    });
    b.collide(w + 0.4, d + 1.4, 0, 0, H + tinggi * 0.7, 2.5); // atapnya hanya menghalangi kamera
    papan(b, nama, 2.5, 0.5, -w / 2 - 0.08, H + 0.18, 0, '#2f6b4a', '#f6ecc4', -Math.PI / 2); papan(b, nama, 2.5, 0.5, w / 2 + 0.08, H + 0.18, 0, '#2f6b4a', '#f6ecc4', Math.PI / 2);
    for (const [deret, arah] of [[isi.depan, 1], [isi.belakang, -1]] as const) deret.forEach((jenis, i) => {
      const u = -w / 2 + (i + 0.5) * bay, v = arah * (d / 2 - 0.95); if (jenis === 'kosong') return;
      lapak(b, g, u, v, bay - 0.35, arah, jenis, r); b.collide(bay - 0.3, 1.1, u, v, 1);
      b.at(u, 0, arah * (d / 2 - 0.28), arah > 0 ? 0 : Math.PI, () => {
        const s = (bay - 0.4) / 2.5;
        if (jenis === 'baju' || jenis === 'plastik') b.collide(2.3 * s, 0.7, 0, 0, 2.3, 1.45); // gantungannya hanya menghalangi kamera
        if (jenis === 'baju') barang(b, i % 2 ? 'baju' : 'baju_depan', 0, 2.2, 0.05, 0, s); else if (jenis === 'buah') for (const q of [-0.7, 0, 0.62]) barang(b, 'pisang', q, 2.05, 0, q * 5, 0.95); else if (jenis === 'plastik') barang(b, 'gantungan', 0, 2.35, 0, 0, s);
        // terpal tambahan, dibentangkan pedagangnya sendiri
        if ((i + seed) % 3 === 0) { const w2 = bay + 0.1, wr = (['biru', 'jingga', 'hijau', 'biru', 'merah'] as Terpal[])[(i + seed * 2) % 5]; terpal(b, w2, 0, 1.75, 2.05, -0.1, 2.5, wr, r() < 0.4); b.pakai('kayu', () => { for (const q of [-1, 1]) b.cyl(0.03, 0.025, 2.08, q * (w2 / 2 - 0.06), 0, 1.72, q < 0 ? 0xb99a55 : 0xa88a4a, 5); }); }
      });
      if (i % 2 === 0) { bohlam(b, u, 2.25, v * 0.7); const q = b.letak(u, v * 0.7); catatLampu(q.x, 2.2, q.z, 3, { kerucut: false }); }
    });
  });
}

// ---------- kios ----------
interface Kios { nama: string; bg: string; fg: string; dinding: string; cat?: V3; terpal?: Terpal; belang?: boolean; meja?: string[]; rak?: string; gantung?: string; tutup?: boolean; h?: number }
/** Kios tertutup di tiga sisi, meja dagang di depan, dan emper terpal. Asal = tengah lantai, depan = +z. */
function kios(b: Builder, x: number, z: number, rot: number, w: number, d: number, k: Kios) {
  const g = G(b, x, z, rot), H = k.h ?? 2.7, c = k.cat ?? [1, 1, 1], skala = k.dinding === 'plester' || k.dinding.startsWith('tembok') || k.dinding === 'bata' ? H : 1.5;
  g.kotak('semen', w + 0.2, 0.05, d + 0.3, 0, 0, 0, [0.88, 0.86, 0.82], 2); L.catatLantai({ x, z, rot }, w + 0.2, d + 0.3, 0.05, 'beton');
  g.kotak(k.dinding, w, H, 0.12, 0, 0, -d / 2 + 0.06, c, skala); for (const s of [-1, 1]) g.kotak(k.dinding, 0.12, H, d - 0.12, s * (w / 2 - 0.06), 0, 0.06, c, skala);
  if (k.tutup) g.kotak('seng', w - 0.5, H - 0.45, 0.06, 0, 0.05, d / 2 - 0.12, [0.62, 0.72, 0.8], 1.6);
  b.at(x, 0, z, rot, () => {
    b.pakai('kayu', () => {
    b.box(w - 0.24, 0.02, d - 0.2, 0, H - 0.05, 0, 0x5b4630); // langit-langit
    seng(b, w + 0.7, 0, d / 2 + 0.55, H - 0.02, -d / 2 - 0.35, H + 0.75, [0.95, 0.9, 0.86], x); b.box(w + 0.5, 0.05, d + 0.7, 0, H + 0.24, 0.1, 0x54432f, [0.77 / (d + 0.9), 0, 0]);
    // dinding samping meruncing mengikuti kemiringan atap
    const atap = (q: number) => H - 0.05 + ((d / 2 + 0.55 - q) * 0.77) / (d + 0.9), sisi = new THREE.Shape([[d / 2, H - 0.02], [d / 2, atap(d / 2)], [-d / 2, atap(-d / 2)], [-d / 2, H - 0.02]].map(([q, y]) => new THREE.Vector2(q, y)));
    for (const s of [-1, 1]) b.add(new THREE.ExtrudeGeometry(sisi, { depth: 0.1, bevelEnabled: false }).rotateY(-Math.PI / 2), 0x8a6d50, s * (w / 2 - 0.06) + 0.05); b.box(w - 0.1, 0.72, 0.08, 0, H - 0.04, -d / 2 + 0.06, 0x8a6d50);
    b.box(w, 0.7, 0.08, 0, H - 0.62, d / 2 - 0.02, 0x7d5836); 
    // papan nama berdiri di atas ujung atap, supaya tidak tertutup terpal
    const lp = Math.min(w - 0.3, 5.4); b.box(lp + 0.1, 0.72, 0.05, 0, H + 0.05, d / 2 + 0.42, 0x6b4a2e); for (const s of [-1, 1]) b.box(0.05, 0.6, 0.05, s * lp * 0.4, H, d / 2 + 0.36, 0x4a3524); papan(b, k.nama, lp, 0.62, 0, H + 0.41, d / 2 + 0.45, k.bg, k.fg);
    });
    b.collide(w, 0.3, 0, -d / 2 + 0.1, H + 0.6); for (const s of [-1, 1]) b.collide(0.25, d, s * (w / 2 - 0.06), 0, H + 0.6); b.collide(w + 0.5, d + 0.8, 0, 0, H + 0.8, 2.4);
    b.occlude(w - 0.1, 0.06, 0, -d / 2 + 0.06, H - 0.1); for (const s of [-1, 1]) b.occlude(0.06, d - 0.3, s * (w / 2 - 0.06), 0, H - 0.1);
    if (k.tutup) { b.collide(w, 0.3, 0, d / 2 - 0.12, H); b.pakai('besi', () => { for (let i = 0; i < 9; i++) b.box(w - 0.5, 0.025, 0.09, 0, 0.2 + i * 0.24, d / 2 - 0.11, 0x6b7a86); }); return; }
    if (k.terpal) { const y = H - 0.2; terpal(b, w + 0.2, 0, d / 2 + 1.75, y - 0.5, d / 2 + 0.05, y + 0.1, k.terpal, k.belang); b.pakai('kayu', () => { for (const s of [-1, 1]) b.cyl(0.032, 0.028, y - 0.48, s * (w / 2), 0, d / 2 + 1.72, s < 0 ? 0xb99a55 : 0xa88a4a, 5); }); }
    if (k.rak) for (let q = -w / 2 + 1.4, i = 0; q <= w / 2 - 1.2; q += 2.5, i++) barang(b, k.rak, q + (w % 2.5) / 4, 0.05, -d / 2 + 0.36);
    if (k.gantung) for (let q = -w / 2 + 1.35; q <= w / 2 - 1.2; q += 2.5) barang(b, k.gantung, q + (w % 2.5) / 4, H - 0.72, d / 2 - 0.1);
    bohlam(b, 0, H - 0.6, 0.2); const q = b.letak(0, d / 2 + 1.1); catatLampu(q.x, H - 0.6, q.z, Math.min(4.2, w * 0.52), { kerucut: false });
  });
  if (k.meja) {
    const zm = d / 2 - 0.42; g.kotak('kayu', w - 0.5, 0.07, 0.8, 0, 0.8, zm, [0.95, 0.85, 0.72], 1.5); g.kotak('kayu', w - 0.6, 0.78, 0.05, 0, 0.04, zm + 0.34, [0.7, 0.6, 0.5], 1.2);
    b.at(x, 0, z, rot, () => { b.collide(w - 0.4, 0.85, 0, zm, 1.05); k.meja!.forEach((m, i) => barang(b, m, -w / 2 + 0.3 + ((w - 0.6) * (i + 0.5)) / k.meja!.length, 0.87, zm)); });
  }
  return g;
}

/** Rumah toko: satu atau dua lantai, tembok kusam, pintu harmonika, emper. Depan = +z. */
function ruko(b: Builder, x: number, z: number, rot: number, w: number, lantai: 1 | 2, nama: string, cat: number, bg: string, fg: string, i: number) {
  const g = G(b, x, z, rot), d = 7.4, h1 = 3.3, H = lantai === 2 ? 6.3 : 3.5, c = W(cat), terpalnya = (['hijau', 'biru', 'merah', 'jingga'] as Terpal[])[i % 4];
  g.kotak('semen', w + 0.1, 0.16, d + 1.5, 0, 0, 0.7, [0.9, 0.88, 0.84], 2.2);
  for (let k = 0; k < lantai; k++) g.kotak(i % 3 === 1 ? 'tembok_bata' : 'tembok', w, k ? H - h1 : Math.min(H, h1), d, 0, 0.16 + k * h1, 0, c, k ? H - h1 : h1); if (lantai === 1) g.kotak('plester', w, H - h1, d, 0, 0.16 + h1, 0, c);
  const buka = i % 3 !== 2;
  if (!buka) g.kotak('seng', w - 0.9, 2.5, 0.08, 0, 0.16, d / 2 + 0.03, [0.58, 0.68, 0.66], 2);
  if (i % 2) g.atap(w + 0.7, d + 0.9, 1.7, Math.max(0.6, w - 3), 0.16 + H, 0, 0xb5583a); else { g.kotak('plester', w + 0.12, 0.75, 0.16, 0, 0.16 + H, d / 2 - 0.05, c); for (const s of [-1, 1]) g.kotak('plester', 0.16, 0.5, d, s * (w / 2 - 0.02), 0.16 + H, 0, c); }
  b.at(x, 0, z, rot, () => b.pakai('plester', () => {
    b.box(w - 0.1, H - 0.05, d - 0.1, 0, 0.16, 0, 0xe0d8c6); b.collide(w, d, 0, 0, H + 0.7); b.occlude(w - 0.1, d - 0.2, 0, 0, H, 0.16); const f = d / 2;
    if (!(i % 2)) b.box(w - 0.2, 0.06, d - 0.2, 0, 0.16 + H + 0.02, 0, 0x9a968c);
    b.box(w + 0.04, 0.5, 0.05, 0, 0.16, f + 0.01, [0x4f7f6a, 0x5a6f8f, 0x8a4a3c][i % 3]);
    if (buka) {
      // bagian dalam gelap, etalase kaca, dan rak barang di ambang pintu
      b.box(w - 0.9, 2.5, 0.04, 0, 0.16, f + 0.03, 0x3a332c); b.box(w - 0.9, 0.1, 0.12, 0, 2.66, f + 0.04, 0x6b7a78); for (const s of [-1, 1]) b.box(0.22, 2.5, 0.2, s * (w / 2 - 0.52), 0.16, f + 0.1, 0x6f7d7a);
      b.light(w - 1.6, 0.05, 0.03, 0, 2.4, f + 0.06, 0xffe9b8, 'jendela'); b.box(w - 2.2, 0.95, 0.5, 0, 0.16, f + 0.4, 0xb98a55); b.pakai(null, () => b.box(w - 2.3, 0.6, 0.42, 0, 0.45, f + 0.44, 0x9fc6cf)); b.collide(w - 2.1, 0.6, 0, f + 0.4, 1.2);
      barang(b, ['toples', 'kain', 'panci', 'baskom'][i % 4], -0.5, 1.11, f + 0.4); barang(b, ['toples', 'sandal', 'baskom', 'toples'][i % 4], 0.6, 1.11, f + 0.4); barang(b, 'rak_warung', 0, 0.3, f + 0.12, 0, Math.min(1, (w - 1.2) / 2.6));
    } else b.pakai('besi', () => { for (let k = 0; k < 14; k++) b.box(0.04, 2.5, 0.05, -w / 2 + 0.55 + (k * (w - 1.1)) / 13, 0.16, f + 0.06, 0x56666a); });
    terpal(b, w - 0.1, 0, f + 1.5, 2.55, f + 0.02, 3.0, terpalnya, i % 2 === 1); for (const s of [-1, 1]) batang(b, [s * (w / 2 - 0.15), 2.5, f + 1.46], [s * (w / 2 - 0.15), 2.2, f + 0.02], 0.018, 0x6f747b, 4);
    papan(b, nama, w - 0.7, 0.72, 0, 3.52, f + 0.06, bg, fg); b.box(w - 0.6, 0.8, 0.04, 0, 3.12, f + 0.01, 0x5b4a3a);
    if (lantai === 2) {
      const n = w > 5 ? 2 : 1; for (let k = 0; k < n; k++) { const q = n === 1 ? 0 : (k ? 1 : -1) * w * 0.23; b.box(1.5, 1.35, 0.08, q, 4.45, f + 0.01, 0xeee4cf); b.light(1.3, 1.15, 0.1, q, 4.55, f + 0.01, 0x9fc4c9, 'jendela'); b.box(0.06, 1.15, 0.14, q, 4.55, f + 0.01, 0xe4dac4); b.box(1.7, 0.08, 0.4, q, 5.95, f + 0.15, 0xbdb5a4); }
      b.box(0.5, 0.42, 0.34, w / 2 - 0.5, 4, f + 0.2, 0xd8d6cc);
    }
  }));
}

function gerbang(b: Builder, x: number, z: number) {
  const g = G(b, x, z, 0), hijau = W(0x3f8a5c), krem = W(0xf2e6c6), kuning = W(0xe9b93f);
  for (const s of [-1, 1]) {
    const p = s * 4.4; g.kotak('semen', 1.35, 0.4, 1.35, p, 0, 0); g.kotak('plester', 1, 1.5, 1, p, 0.4, 0, hijau, 2); g.kotak('plester', 1.1, 0.12, 1.1, p, 1.9, 0, kuning); g.kotak('plester', 0.92, 2.3, 0.92, p, 2.02, 0, krem, 2.4); g.kotak('plester', 1.1, 0.14, 1.1, p, 4.32, 0, kuning); g.kotak('plester', 0.86, 1.35, 0.86, p, 4.46, 0, hijau, 2);
    b.at(x, 0, z, 0, () => { b.collide(1.15, 1.15, p, 0, 5); b.box(0.5, 0.62, 0.04, p, 1, 0.52, 0xe9e2cf); papan(b, s < 0 ? 'BUKA 04.00' : 'KEBERSIHAN', 0.86, 0.34, p, 2.9, 0.475, '#f6ecc4', '#2f6b4a'); });
  }
  g.kotak('plester', 7.9, 1.3, 0.42, 0, 4.35, 0, hijau, 2);
  b.at(x, 0, z, 0, () => {
    for (const y of [4.28, 5.62]) b.box(7.9, 0.09, 0.54, 0, y, 0, 0xe9b93f);
    for (const s of [1, -1]) { papan(b, 'PASAR SUKAMAJU', 7.5, 0.95, 0, 5.1, s * 0.225, '#2f6b4a', '#fff0b8', s > 0 ? 0 : Math.PI); papan(b, s > 0 ? 'DINAS PASAR KECAMATAN' : 'TERIMA KASIH, SEMOGA LARIS', 4.6, 0.24, 0, 4.49, s * 0.225, '#f2e6c6', '#2f6b4a', s > 0 ? 0 : Math.PI); }
    // bendera kecil warna-warni di kedua sisi
    for (const s of [-1, 1]) { batang(b, [s * 4.9, 4.4, 0], [s * 13.5, 3.7, 0], 0.012, 0x4a4038, 4); b.cyl(0.05, 0.04, 3.8, s * 13.5, 0, 0, 0xc9a84e, 6); b.collide(0.2, 0.2, s * 13.5, 0, 3.8); for (let i = 0; i < 13; i++) { const q = s * (5.3 + i * 0.64), y = 4.4 - (0.7 * (Math.abs(q) - 4.9)) / 8.6; kainBendera(b, { x: q, y, z: 0, w: 0.32, h: 0.36, warna: [0xd9322d, 0xf7f4ee, 0xf2c23c, 0x3f8fd9, 0x58b368][i % 5], segitiga: true, fase: i * 1.1 + s }); } }
  });
  g.atap(10.4, 1.7, 0.75, 8.6, 5.72, 0, 0xb5583a, 1.3);
}

/** Kios ding dong: ruang temaram dengan lima mesin menghadap pintu. */
function dingdong(b: Builder, x: number, z: number) {
  const w = 11, d = 6.2, c = [0xc9423a, 0x2f6fb0, 0x3f8f5a, 0xd9a93a, 0x7a5ab0];
  kios(b, x, z, 0, w, d, { nama: 'DING DONG  -  Rp100 / KOIN', bg: '#2b2a63', fg: '#7ef0ff', dinding: 'tembok_biru', terpal: 'biru', belang: true, h: 3 });
  b.at(x, 0, z, 0, () => {
    b.box(w - 0.3, 2.1, 0.02, 0, 0.05, -d / 2 + 0.14, 0x3a3766); for (const s of [-1, 1]) b.box(0.02, 2.1, d - 0.5, s * (w / 2 - 0.14), 0.05, 0, 0x3a3766);
    for (let i = 0; i < 5; i++) b.at(-4 + i * 2, 0.05, -1.55, (i - 2) * -0.05, () => {
      b.box(0.86, 1.05, 0.8, 0, 0, 0, c[i]); b.box(0.86, 0.95, 0.5, 0, 1.05, -0.15, c[i]); b.box(0.72, 0.6, 0.05, 0, 1.14, 0.1, 0x15161a); b.light(0.62, 0.48, 0.04, 0, 1.2, 0.115, [0x7ef0ff, 0xff9ad0, 0xb8ff7a][i % 3], 'layar');
      b.box(0.5, 0.06, 0.02, -0.02, 1.3 + (i % 3) * 0.1, 0.14, 0x2a3570); b.box(0.86, 0.26, 0.62, 0, 2, -0.09, 0x2b2a63); b.light(0.7, 0.16, 0.02, 0, 2.05, 0.225, [0xffe14d, 0xff7a5c][i % 2], 'layar');
      b.box(0.84, 0.06, 0.36, 0, 0.98, 0.36, 0x26262e, [0.2, 0, 0]); b.cyl(0.02, 0.02, 0.12, -0.2, 1.04, 0.4, 0xd9d9d9, 5); b.blob(0.04, -0.2, 1.18, 0.4, 0xe8433f); for (const q of [0.05, 0.17, 0.29]) b.cyl(0.035, 0.035, 0.03, q, 1.04, 0.42, [0xf2c23c, 0x3fa66a, 0xe8433f][Math.round(q * 8) % 3], 7);
      b.box(0.2, 0.26, 0.02, 0.2, 0.36, 0.41, 0x8d9299); b.collide(0.95, 1, 0, 0.05, 2.2); b.cyl(0.16, 0.19, 0.44, 0.1, 0, 1.05, [0xd8483a, 0x3a74b8][i % 2], 9);
    });
    b.box(1.1, 0.95, 0.5, 4.3, 0.05, 1.9, 0x9a7146); b.collide(1.1, 0.5, 4.3, 1.9, 1); papan(b, 'TUKAR KOIN', 0.95, 0.3, 4.3, 0.72, 2.16, '#f2c23c', '#7a241c');
  });
}

function rumahWarga(b: Builder) {
  L.RUMAH_PASAR.forEach((h, i) => {
    b.prop(h.kind, h.x, 0, h.z, h.rot, 1, catRumah(i * 4 + 2)); const c = h.kind === 'rumah_c';
    b.at(h.x, 0, h.z, h.rot, () => { teduhTeras(b, c); b.collide(c ? 6.3 : 6.9, 4.25, 0, -0.93, c ? 5.6 : 3.6); b.occlude(c ? 6 : 6.7, 4.05, 0, -0.93, c ? 5 : 3.1); for (const s of [-1, 1]) b.collide(0.3, 0.3, s * 3.3, 2.98, 2.6); b.collide(c ? 7 : 8, 2.5, 0, 2.4, c ? 5.2 : 3.4, 2.5); if (c) b.collide(0.95, 4.6, 3.66, 0.2, 2.7); else b.collide(1.35, 0.5, -1.85, 1.62, 0.85); });
    for (const [u, v, fn] of [[-2.6, -6.6, banana], [2.6, -7.4, i % 2 ? palm : banana], [5.6, -3, tree], [-4.6, 3, bush], [4.7, 2.8, bush]] as const) { const q = L.diTapak(h, u, v); if (Math.abs(q.z) > 5 && !L.RUMAH_PASAR.some((o) => o !== h && Math.hypot(o.x - q.x, o.z - q.z) < 6)) fn(b, q.x, q.z, i * 5 + Math.round(u + 9)); }
  });
}

// ---------- orang ----------
const SK = [0xe9a470, 0xf6b98a, 0xd98f5c], ibu = { lash: true };
/** Pedagang dan pembeli yang tetap di tempatnya: [penampilan, x, z, arah hadap, pose]. Yang punya peran cerita diatur game/. */
const ORANG: [Look, number, number, number, Pose?][] = [
  [{ skin: SK[0], hair: 0x33272a, shirt: 0xb5533c, pants: 0x4a5f3c, style: 'kerudung', skirt: true, adult: true, veil: 0xe9c46a, skirtPrint: 'batik', skirtColor: 0xd9b080, feet: 0x7a4f3a, size: 0.96, face: ibu }, 253.6, -25.6, Math.PI],
  [{ skin: SK[2], hair: 0x33272a, shirt: 0xd9d2bf, pants: 0x4b4640, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0x4f7a4a, second: 0x3a5c38 }], feet: 0x4a3a32, face: { moustache: true } }, 244.4, -35.2, 0],
  [{ skin: SK[1], hair: 0x4a3734, shirt: 0x7a5ab0, pants: 0x7d3f56, style: 'kerudung', skirt: true, adult: true, veil: 0xcfe0ea, skirtPrint: 'bunga', skirtColor: 0xd99ab0, feet: 0x7a4f3a, size: 0.95, face: ibu }, 273.8, -24.8, Math.PI],
  [{ skin: SK[0], hair: 0x33272a, shirt: 0x3f8f78, pants: 0x55525c, style: 'pendek', adult: true, print: 'garis', printColor: 0xd9ecd8, feet: 0x4a3a32, face: { mood: 'senang' } }, 288.6, -38.6, 0],
  [{ skin: SK[2], hair: 0x8d8a8c, shirt: 0x8a5a3c, pants: 0x5a4a3c, style: 'kuncir', skirt: true, adult: true, print: 'batik', printColor: 0xe0b878, skirtPrint: 'batik', skirtColor: 0xc49a6a, feet: 0x7a4f3a, size: 0.93, face: { lines: true, lash: true } }, 264.4, -47.7, 0.6],
  [{ skin: SK[1], hair: 0x4a3734, shirt: 0xe07a5a, pants: 0x4f5f8a, style: 'bob', skirt: true, adult: true, print: 'bunga', printColor: 0xfbe3b0, feet: 0xb5533c, size: 0.96, face: ibu }, 250.6, -29.2, 0.1],
  // pedagang tikar dan pembeli di lorong
  [{ skin: SK[2], hair: 0x33272a, shirt: 0x5f8f4a, pants: 0x5a4a3c, style: 'kerudung', skirt: true, adult: true, veil: 0xb5533c, skirtPrint: 'batik', skirtColor: 0xc49a6a, feet: 0x7a4f3a, size: 0.94, face: ibu }, 257.3, -26.4, Math.PI / 2],
  [{ skin: SK[0], hair: 0x33272a, shirt: 0xe8c04a, pants: 0x4b4640, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0xc9a35c, second: 0xa87f45 }], feet: 0x4a3a32, face: { moustache: true } }, 267.3, -21.4, -Math.PI / 2],
  [{ skin: SK[1], hair: 0x4a3734, shirt: 0x3a74b8, pants: 0x33414f, style: 'kerudung', skirt: true, adult: true, veil: 0xf4efe6, skirtColor: 0x33414f, feet: 0xb5533c, size: 0.96, face: ibu }, 265.2, -21.3, 1.6],
  [{ skin: SK[0], hair: 0x33272a, shirt: 0xb5533c, pants: 0x6b5a48, style: 'pendek', adult: true, print: 'garis', printColor: 0xe8c08a, feet: 0x4a3a32 }, 285.4, -32.6, 0.2],
  [{ skin: SK[1], hair: 0x33272a, shirt: 0xe88aa8, pants: 0x7d3f56, style: 'kuncir', skirt: true, adult: true, skirtColor: 0x7d3f56, feet: 0x7a4f3a, size: 0.95, face: ibu }, 281, -35.3, 3.0],
  [{ skin: SK[2], hair: 0x33272a, shirt: 0x4a6a8c, pants: 0x4b4640, style: 'cepak', adult: true, feet: 0x3a3030, face: { moustache: true } }, 251, -7, 0.4],
];

export function pasar(b: Builder, scene: THREE.Scene) {
  const r = rng(61), g = G(b, 0, 0, 0), asli = b.shape;
  // seluruh pasar selalu terlihat bersama, jadi permukaan bertekstur digabung jadi satu potong per bahan
  b.shape = (geo, bahan) => asli.call(b, geo, bahan, P.x, P.z);
  gerbang(b, P.x, -13);
  // lorong utama dan lorong antarlos dari semen yang pecah-pecah
  for (let z = -14.4; z > -46; z -= 2.6) for (const s of [-1, 1]) if (r() > 0.08) g.kotak('semen', 2.5 + r() * 0.1, 0.045, 2.5, P.x + s * 1.3 + (r() - 0.5) * 0.12, -0.012 - r() * 0.012, z, [0.86 + r() * 0.12, 0.83 + r() * 0.1, 0.78 + r() * 0.1], 2.6);

  // --- los ---
  los(b, 244, -25, 26, 6, { depan: ['buah', 'sayur', 'kosong', 'jajan', 'buah', 'sembako', 'bumbu', 'sayur'], belakang: ['sayur', 'bumbu', 'sayur', 'buah', 'sayur', 'kosong', 'sayur', 'bumbu'] }, 'LOS SAYUR', 3);
  los(b, 244, -36.4, 26, 6, { depan: ['sayur', 'sembako', 'bumbu', 'sembako', 'jajan', 'sayur', 'buah', 'jajan'], belakang: ['sandal', 'baju', 'baju', 'plastik', 'kosong', 'baju', 'sandal', 'baju'] }, 'LOS SEMBAKO', 4);
  los(b, 281, -23.8, 24, 5.6, { depan: ['baju', 'baju', 'sandal', 'plastik', 'plastik', 'kosong', 'baju'], belakang: ['jajan', 'sandal', 'kosong', 'jajan', 'baju', 'plastik', 'baju'] }, 'LOS PAKAIAN', 5);
  los(b, 282, -40, 22, 6, { depan: ['ikan', 'ikan', 'kosong', 'ikan', 'ikan', 'bumbu', 'ikan'], belakang: ['ikan', 'kosong', 'sayur', 'ikan', 'bumbu', 'kosong', 'sembako'] }, 'LOS IKAN', 6);

  // --- deretan kios di utara ---
  kios(b, 244, -51.6, 0, 8.2, 5, { nama: 'TOKO MAINAN JAYA', bg: '#d8392f', fg: '#ffe14d', dinding: 'tembok_merah', cat: [1, 0.96, 0.86], terpal: 'kuning', belang: true, meja: ['mainan', 'mainan', 'mainan', 'mainan', 'mainan'], rak: 'rak_mainan', gantung: 'gantungan', h: 3 });
  kios(b, 234.6, -51.9, 0, 7.4, 4.6, { nama: 'KONVEKSI BAROKAH', bg: '#f2e6c4', fg: '#2f6b4a', dinding: 'kayu', cat: [0.9, 0.85, 0.8], terpal: 'hijau', meja: ['kain', 'kain', 'kain'], gantung: 'baju' });
  kios(b, 253.2, -51.8, 0, 6.6, 4.6, { nama: 'PLASTIK MURAH', bg: '#2466ab', fg: '#ffffff', dinding: 'plester', cat: [0.86, 0.95, 1], terpal: 'jingga', meja: ['baskom', 'ember', 'panci'], gantung: 'gantungan', rak: 'rak_warung' });
  kios(b, 270.5, -58.6, 0, 6.8, 5, { nama: 'WARTEG BAHARI', bg: '#3f7f55', fg: '#fff0b8', dinding: 'tembok_biru', terpal: 'hijau', belang: true, meja: ['kue', 'panci', 'tempe', 'toples'], rak: 'rak_warung' });
  dingdong(b, L.PLACES.dingdong.x, -58);
  // --- kios menghadap jalan ---
  kios(b, 232, -15.6, 0.02, 6, 4, { nama: 'WARUNG NASI BU DARMI', bg: '#f2c23c', fg: '#7a241c', dinding: 'anyaman', terpal: 'biru', meja: ['toples', 'kue', 'panci'], rak: 'rak_warung' });
  kios(b, 239.6, -15.9, -0.03, 5.6, 4, { nama: 'SOL SEPATU & KUNCI', bg: '#e9e2cf', fg: '#33414f', dinding: 'kayu', cat: [0.8, 0.8, 0.82], tutup: true });
  kios(b, 249.6, -16, 0, 6.6, 4.2, { nama: 'SEMBAKO H. MAMAT', bg: '#b8443a', fg: '#fff3d0', dinding: 'plester', cat: [1, 0.94, 0.8], terpal: 'merah', belang: true, meja: ['toples', 'telur', 'kerupuk'], rak: 'rak_warung' });
  kios(b, 277.6, -15.8, 0.03, 6.4, 4, { nama: 'JAMU & OBAT', bg: '#3f7f55', fg: '#f6ecc4', dinding: 'kayu', cat: [1, 0.92, 0.8], terpal: 'jingga', meja: ['toples', 'toples', 'bawang'], rak: 'rak_warung' });
  kios(b, 285, -16.1, -0.02, 6.2, 4, { nama: 'BUAH SEGAR', bg: '#d9762e', fg: '#fff7dc', dinding: 'anyaman', terpal: 'kuning', meja: ['jeruk', 'apel', 'mangga', 'salak'], gantung: 'gantungan' });

  // --- lapak tikar di bawah ketapang dan barang di pinggir lorong ---
  const pohon = [269.4, -51.2]; tree(b, pohon[0], pohon[1], 2, 1.55); b.at(pohon[0], 0, pohon[1], 0, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; b.box(1.15, 0.36, 0.26, Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55, 0xb9b3a4, [0, -a + 1.571, 0]); } });
  for (const [x, z, rot, isi, payung] of [[264.6, -46.4, 0.1, ['cabai', 'tomat', 'bawang']], [267.4, -46.2, -0.12, ['anyaman', 'anyaman']], [273.8, -47.6, -0.5, ['salak', 'pepaya', 'jeruk']], [264.2, -51.6, 1.3, ['sayur', 'jagung', 'terong']], [258.6, -47.4, 0.05, ['sandal', 'sandal']],
    // di kiri kanan lorong utama dan di pelataran tengah, sebagian berpayung
    [258.3, -26.2, Math.PI / 2, ['tomat', 'cabai', 'sayur'], 'payung'], [266.3, -21.6, -Math.PI / 2, ['jeruk', 'salak', 'pepaya'], 'payung_hijau'], [266.6, -26.4, -Math.PI / 2, ['mainan', 'mainan']], [258.2, -36.6, Math.PI / 2, ['bawang', 'bawang_putih', 'kentang'], 'payung_hijau'], [267, -40.4, -Math.PI / 2, ['terong', 'jagung', 'tomat'], 'payung'],
    [285.6, -31.4, 0.2, ['udang', 'tahu', 'tempe'], 'payung'], [289.4, -31.8, -0.1, ['panci', 'panci']], [281.8, -48.6, 0.1, ['kue', 'kue'], 'payung_hijau'], [290.2, -49, -0.3, ['kain', 'kain']], [236, -44.2, 0.1, ['anyaman', 'anyaman']], [231.4, -44, -0.1, ['kentang', 'sayur', 'terong'], 'payung']] as [number, number, number, string[], string?][])
    b.at(x, 0, z, rot, () => { if (payung) barang(b, payung, 0.75, 0.02, -0.5); barang(b, 'tikar', 0, 0.01, 0); isi.forEach((n, i) => barang(b, n, -0.62 + (1.24 * (i + 0.5)) / isi.length, 0.035, 0.1, 0, 0.9)); b.collide(1.7, 1.1, 0, 0, 0.5); });
  for (const [n, x, z, rot, s] of [['karung', 257.6, -17.2, 0.4, 1], ['kelapa', 266.8, -17, 0, 1.1], ['keranjang', 258.4, -21.4, 0, 1], ['keranjang', 257.9, -20.6, 0, 0.85], ['karung', 230.4, -33.2, 1.5, 1], ['beras', 257.9, -32.4, 1.2, 1], ['ember', 270.4, -29, 0.4, 1], ['keranjang', 269.4, -34.8, 0, 1.1], ['keranjang', 270.2, -34.4, 0, 0.9], ['karung', 294.6, -30.8, 0.9, 1], ['anyaman', 257.4, -44.8, 1.2, 1.1], ['sapu', 249.6, -48.3, 0, 1], ['kelapa', 288.8, -17.2, 0, 1], ['kol', 246.2, -32.3, 0.4, 1]] as const) b.at(x, 0, z, rot, () => { barang(b, n, 0, 0, 0, 0, s); if (n !== 'sapu') b.collide(0.75 * s, 0.6 * s, 0, 0, 0.6); });

  // --- depan pasar: angkot ngetem. Becak, motor, dan sepedanya ada di PARKIRAN ---
  { let m: THREE.Mesh | null = null; for (const [x, z, rot] of [[235.4, -5.9, Math.PI / 2], [229.9, -6.1, Math.PI / 2 + 0.03]]) { m = m ? kembarParkir(m) : kendaraanParkir('angkot', 0x2f9e6b); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.add(m); scene.add(g); b.at(x, 0, z, rot, () => b.collide(1.7, 4, 0, 0, 1.9)); } }
  b.at(228.6, 0, -11, 0, () => { papan(b, 'ANGKOT 03  KAMPUNG - PASAR', 2, 0.42, 0, 2.25, 0.04, '#ffffff', '#1d5fa8'); b.cyl(0.04, 0.04, 2.5, 0, 0, 0, 0x6f747b, 6); b.collide(0.2, 0.2, 0, 0, 2.5); });

  // --- ruko tua di seberang jalan dan di belakang pasar ---
  const RUKO: [number, number, number, number, 1 | 2, string, number, string, string][] = [
    [236, 13.4, Math.PI, 6, 2, 'TOKO SUMBER REJEKI', 0xf0dcb0, '#b8443a', '#fff3d0'], [242.1, 13.4, Math.PI, 6, 1, 'WARTEL MAJU', 0xc9e0d8, '#1d5fa8', '#ffffff'],
    [252.5, 13.6, Math.PI, 6.4, 1, 'BAKSO PAK DE', 0xf2cfb0, '#f2c23c', '#8a241c'], [264.6, 13.4, Math.PI, 5.8, 2, 'FOTO KOPI & ATK', 0xdfe3c4, '#2f6b4a', '#fff0b8'], [270.5, 13.4, Math.PI, 5.8, 2, 'KASET & VCD', 0xe8c6c0, '#33414f', '#ffe14d'],
    [282, 13.6, Math.PI, 6.4, 1, 'BAN & BENGKEL', 0xd9d4c6, '#e9e2cf', '#33414f'], [233.5, -71, 0, 6.4, 2, 'PENGINAPAN MELATI', 0xe9d6ae, '#7a4a2c', '#f6e7b8'], [240, -71, 0, 6.4, 1, 'TOKO KAIN', 0xc6d8e4, '#2466ab', '#ffffff'], [275.5, -71.5, 0, 6.4, 2, 'KOPERASI PASAR', 0xdce8cc, '#f2c23c', '#3d5226'],
  ];
  RUKO.forEach(([x, z, rot, w, n, nama, cat, bg, fg], i) => ruko(b, x, z, rot, w, n, nama, cat, bg, fg, i));
  rumahWarga(b);

  // --- pohon dan semak: menutup tepi pasar, jadi dari jauh atapnya menyembul di antara tajuk ---
  for (const [x, z, s, k] of [[225, -21, 1, 1.1], [224.4, -33, 2, 1.15], [225.6, -45, 0, 1.1], [226, -59, 3, 1.1], [247, -66, 2, 1.2], [259, -66.5, 1, 1.25], [266, -68, 5, 1.1], [290, -66, 4, 1.2], [298.4, -56, 2, 1.15], [299.6, -43, 1, 1.1], [299, -29, 3, 1], [268, -8.8, 2, 0.8], [247.2, 11, 3, 0.95], [258.6, 11.6, 0, 0.95], [277, 11.2, 5, 0.9], [289.4, 12, 1, 1], [228, 12, 2, 1], [330, -12, 1, 1.1], [338, 11, 2, 1.1], [343, -8.5, 0, 1.2], [326, 22, 3, 1]]) tree(b, x, z, s, k);
  for (const [x, z] of [[222, -52], [228.4, -66], [253, -69], [283, -69], [297, -65], [301.5, -36], [196, -20], [198, 18], [225, 21], [246, 23], [261, 24], [275, 22], [297, 23], [334, -20], [342, 24], [322, -9.5]]) palm(b, x, z, Math.round(x + z));
  for (const [x, z] of [[222, -40], [221.4, -44], [253, -63.4], [286, -67.8], [300.4, -49], [293, 20], [232, 21.6], [269, 21.4], [198, -24], [325, 16]]) banana(b, x, z, Math.round(x));
  const bebas = (x: number, z: number, m: number) => L.tepiPasar(x, z) > m && !(z < 0 && z > -14 && Math.abs(x - P.x) < 38 + m) && !L.paddyCell(x, z) && Math.abs(z) > 4.4 + m && Math.max(Math.abs(x - 261) - 31, Math.abs(z - 9.5) - 9) > m && !L.RUMAH_PASAR.some((h) => Math.hypot(h.x - x, h.z - z) < 6 + m) && !RUKO.some((q) => Math.hypot(q[0] - x, q[1] - z) < 5.5 + m);
  for (let i = 0, n = 0; i < 700 && n < 90; i++) { const x = 190 + r() * 156, z = -84 + r() * 118; if (bebas(x, z, 0.6)) { bush(b, x, z, i); n++; } }
  const rumput: [number, number, number, number][] = [];
  for (let i = 0; i < 7000; i++) { const x = 189 + r() * 157, z = -110 + r() * 220; if (bebas(x, z, 0.2)) rumput.push([x, 0, z, 0.7 + r() * 0.8]); }
  pasangPapan(scene); b.shape = asli;

  // --- pedagang: badannya diam, hanya kepala dan matanya yang bergerak; tidak digambar dari jauh ---
  const orang = ORANG.map(([look, x, z, yaw, pose]) => {
    const v = new Villager(look), peta = (v.mesh.material as THREE.MeshToonMaterial).map!, kecil = document.createElement('canvas'); kecil.width = kecil.height = 512;
    kecil.getContext('2d', KANVAS)!.drawImage(peta.image as HTMLCanvasElement, 0, 0, 512, 512); peta.image = kecil; // tekstur pembantu cukup setengahnya
    v.root.position.set(x, L.walkHeight(x, z), z); v.root.rotation.y = yaw; scene.add(v.root); v.update(0.3, pose ?? 'diam');
    b.at(x, 0, z, 0, () => b.collide(0.4, 0.4, 0, 0, 1.6)); return { v, x, z, pose: pose ?? ('diam' as Pose) };
  });
  return {
    rumput,
    update(dt: number, p: THREE.Vector3) { for (const o of orang) { const d = Math.hypot(o.x - p.x, o.z - p.z); o.v.root.visible = d < 60; if (d < 60) o.v.detail(d); if (d < 26) o.v.update(dt, o.pose); } },
  };
}
